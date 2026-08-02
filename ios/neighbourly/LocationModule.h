#import <React/RCTBridgeModule.h>

/**
 * LocationModule — iOS side of the native bridge.
 *
 * The full implementation lives in `LocationModule.mm`. We keep an ObjC++
 * source (rather than Swift) so the module registers without an extra
 * bridging-header file, which keeps this assignment's native footprint
 * intentionally small.
 */
@interface LocationModule : NSObject <RCTBridgeModule>
@end
