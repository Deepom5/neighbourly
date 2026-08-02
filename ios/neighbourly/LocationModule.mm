#import "LocationModule.h"
#import <CoreLocation/CoreLocation.h>

/**
 * LocationModule — iOS implementation.
 *
 * Uses `CLLocationManager` to request a one-shot fix via
 * `-requestLocation`. On first call we ask for "When In Use" authorization;
 * if the user has already granted or denied, we short-circuit. The pending
 * JS promise is stored on the instance so the async delegate callbacks can
 * resolve/reject it.
 *
 * Permission strings live in Info.plist under
 * `NSLocationWhenInUseUsageDescription`.
 */

@interface LocationModule () <CLLocationManagerDelegate>
@property (nonatomic, strong) CLLocationManager *locationManager;
@property (nonatomic, copy) RCTPromiseResolveBlock pendingResolve;
@property (nonatomic, copy) RCTPromiseRejectBlock pendingReject;
@end

@implementation LocationModule

RCT_EXPORT_MODULE(LocationModule);

+ (BOOL)requiresMainQueueSetup {
  // CLLocationManager must be created on the main thread.
  return YES;
}

- (dispatch_queue_t)methodQueue {
  return dispatch_get_main_queue();
}

- (void)ensureManager {
  if (self.locationManager == nil) {
    self.locationManager = [[CLLocationManager alloc] init];
    self.locationManager.delegate = self;
    self.locationManager.desiredAccuracy = kCLLocationAccuracyHundredMeters;
  }
}

- (NSString *)isoTimestampFromDate:(NSDate *)date {
  NSDateFormatter *formatter = [[NSDateFormatter alloc] init];
  formatter.dateFormat = @"yyyy-MM-dd'T'HH:mm:ss.SSSXXX";
  formatter.locale = [NSLocale localeWithLocaleIdentifier:@"en_US_POSIX"];
  formatter.timeZone = [NSTimeZone timeZoneWithName:@"UTC"];
  return [formatter stringFromDate:date ?: [NSDate date]];
}

- (void)resolvePendingWithLocation:(CLLocation *)loc {
  if (self.pendingResolve == nil) return;
  NSDictionary *payload = @{
    @"latitude": @(loc.coordinate.latitude),
    @"longitude": @(loc.coordinate.longitude),
    @"accuracy": @(loc.horizontalAccuracy),
    @"timestamp": [self isoTimestampFromDate:loc.timestamp],
    @"source": @"ios-native",
  };
  RCTPromiseResolveBlock resolve = self.pendingResolve;
  self.pendingResolve = nil;
  self.pendingReject = nil;
  resolve(payload);
}

- (void)rejectPendingWithCode:(NSString *)code message:(NSString *)message {
  if (self.pendingReject == nil) return;
  RCTPromiseRejectBlock reject = self.pendingReject;
  self.pendingResolve = nil;
  self.pendingReject = nil;
  reject(code, message, nil);
}

RCT_EXPORT_METHOD(getCurrentLocation:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  [self ensureManager];

  // Only one request may be in flight at a time. Cancel any previous one so
  // the newer call wins — matches typical "latest wins" screen behaviour.
  if (self.pendingReject != nil) {
    RCTPromiseRejectBlock previous = self.pendingReject;
    self.pendingResolve = nil;
    self.pendingReject = nil;
    previous(@"E_LOCATION_CANCELLED", @"Cancelled by a newer request", nil);
  }

  self.pendingResolve = resolve;
  self.pendingReject = reject;

  CLAuthorizationStatus status = self.locationManager.authorizationStatus;
  switch (status) {
    case kCLAuthorizationStatusAuthorizedWhenInUse:
    case kCLAuthorizationStatusAuthorizedAlways:
      [self.locationManager requestLocation];
      break;
    case kCLAuthorizationStatusNotDetermined:
      // Prompt the user; -locationManagerDidChangeAuthorization: will resume.
      [self.locationManager requestWhenInUseAuthorization];
      break;
    case kCLAuthorizationStatusDenied:
    case kCLAuthorizationStatusRestricted:
    default:
      [self rejectPendingWithCode:@"E_LOCATION_DENIED"
                          message:@"Location permission denied. Enable it in Settings › Neighbourly."];
      break;
  }
}

#pragma mark - CLLocationManagerDelegate

- (void)locationManagerDidChangeAuthorization:(CLLocationManager *)manager {
  if (self.pendingResolve == nil && self.pendingReject == nil) return;
  switch (manager.authorizationStatus) {
    case kCLAuthorizationStatusAuthorizedWhenInUse:
    case kCLAuthorizationStatusAuthorizedAlways:
      [manager requestLocation];
      break;
    case kCLAuthorizationStatusDenied:
    case kCLAuthorizationStatusRestricted:
      [self rejectPendingWithCode:@"E_LOCATION_DENIED"
                          message:@"Location permission denied."];
      break;
    case kCLAuthorizationStatusNotDetermined:
    default:
      // Still waiting for user to answer the prompt.
      break;
  }
}

- (void)locationManager:(CLLocationManager *)manager
     didUpdateLocations:(NSArray<CLLocation *> *)locations
{
  CLLocation *loc = locations.lastObject;
  if (loc == nil) {
    [self rejectPendingWithCode:@"E_LOCATION_UNAVAILABLE"
                        message:@"No location returned by CoreLocation."];
    return;
  }
  [self resolvePendingWithLocation:loc];
}

- (void)locationManager:(CLLocationManager *)manager
       didFailWithError:(NSError *)error
{
  [self rejectPendingWithCode:@"E_LOCATION_FAILED"
                      message:error.localizedDescription ?: @"Failed to read location"];
}

/**
 * Samples up to `count` mock coordinates uniformly scattered around the
 * user's current position, each within `radiusKm`. Each entry carries the
 * exact great-circle distance and bearing (deg from north) so the JS layer
 * doesn't have to re-derive them.
 *
 * A real integration would query a POI service (MKLocalSearch,
 * Google Places, …) — this implementation is intentionally offline so the
 * demo works without network access or API keys.
 */
RCT_EXPORT_METHOD(getNearbyCoordinates:(double)radiusKm
                  count:(NSInteger)count
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  double safeRadius = radiusKm > 0 ? radiusKm : 1.0;
  NSInteger safeCount = count > 0 ? count : 5;
  if (safeCount > 50) safeCount = 50; // Guardrail against accidental huge asks.

  // Anchor at the same mock coordinate used by getCurrentLocation so the
  // Nearby list feels consistent with the "current position" card.
  const double baseLat = 37.7749;
  const double baseLng = -122.4194;
  const double earthRadiusKm = 6371.0088;
  const double baseLatRad = baseLat * M_PI / 180.0;

  NSMutableArray *points = [NSMutableArray arrayWithCapacity:safeCount];
  for (NSInteger i = 0; i < safeCount; i++) {
    // Golden-angle sampling gives a stable, spread-out ring that still
    // looks organic — much nicer than pure random for a small N.
    double bearingDeg = fmod(i * 137.508, 360.0);
    double bearingRad = bearingDeg * M_PI / 180.0;
    // Radial distance chosen from a sqrt distribution → uniform *area* fill.
    double t = ((double)(i + 1)) / ((double)safeCount);
    double distanceKm = safeRadius * sqrt(t);

    double angularDistance = distanceKm / earthRadiusKm;
    double sinBase = sin(baseLatRad);
    double cosBase = cos(baseLatRad);
    double sinAng = sin(angularDistance);
    double cosAng = cos(angularDistance);

    double newLatRad = asin(sinBase * cosAng + cosBase * sinAng * cos(bearingRad));
    double newLngRad = (baseLng * M_PI / 180.0) +
        atan2(sin(bearingRad) * sinAng * cosBase,
              cosAng - sinBase * sin(newLatRad));

    NSDictionary *point = @{
      @"latitude": @(newLatRad * 180.0 / M_PI),
      @"longitude": @(newLngRad * 180.0 / M_PI),
      @"distanceKm": @(distanceKm),
      @"bearingDeg": @(bearingDeg),
    };
    [points addObject:point];
  }

  NSDateFormatter *formatter = [[NSDateFormatter alloc] init];
  formatter.dateFormat = @"yyyy-MM-dd'T'HH:mm:ss.SSSXXX";
  formatter.locale = [NSLocale localeWithLocaleIdentifier:@"en_US_POSIX"];
  formatter.timeZone = [NSTimeZone timeZoneWithName:@"UTC"];

  NSDictionary *payload = @{
    @"origin": @{
      @"latitude": @(baseLat),
      @"longitude": @(baseLng),
    },
    @"radiusKm": @(safeRadius),
    @"points": points,
    @"timestamp": [formatter stringFromDate:[NSDate date]],
    @"source": @"ios-native",
  };
  resolve(payload);
}

@end
