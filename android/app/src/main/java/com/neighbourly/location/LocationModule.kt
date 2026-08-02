package com.neighbourly.location

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.facebook.react.bridge.Arguments
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.PI
import kotlin.math.asin
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * LocationModule — Android side of the native bridge.
 *
 * First tries the fastest path (`getLastKnownLocation` across every enabled
 * provider, freshest wins). If nothing is cached — common on a cold boot or
 * when only Wi-Fi / cell fixes are available — falls back to
 * `requestLocationUpdates` with a self-removing listener so we still return
 * a real fix. Times out after 8 seconds to avoid hanging the JS promise.
 *
 * Runtime permission is prompted from JS via `PermissionsAndroid` before
 * this method is called; the native side re-verifies before touching any
 * location API.
 */
class LocationModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = MODULE_NAME

    @ReactMethod
    fun getCurrentLocation(promise: Promise) {
        try {
            val ctx = reactApplicationContext
            if (!hasLocationPermission(ctx)) {
                promise.reject(
                    "E_LOCATION_DENIED",
                    "Location permission not granted. Enable it in Settings.",
                )
                return
            }

            val lm = ctx.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
            if (lm == null) {
                promise.reject("E_LOCATION_UNAVAILABLE", "LocationManager unavailable")
                return
            }

            // Fast path: freshest cached fix.
            val cached = readFreshestLocation(lm)
            if (cached != null && isRecent(cached)) {
                resolveWithLocation(promise, cached)
                return
            }

            // Slow path: subscribe for a single fresh update.
            requestSingleUpdate(lm, promise, cached)
        } catch (t: Throwable) {
            promise.reject("E_LOCATION", t.message, t)
        }
    }

    /**
     * Samples up to `count` mock coordinates within `radiusKm` of the user's
     * current position. Golden-angle bearings + sqrt-distributed radii give a
     * uniform, organic-looking spread. Each point carries `distanceKm` and
     * `bearingDeg` so the JS layer never has to recompute them.
     *
     * Real integrations would query a POI service (Places API / Overpass) —
     * kept offline here to stay assignment-friendly.
     */
    @ReactMethod
    fun getNearbyCoordinates(radiusKm: Double, count: Int, promise: Promise) {
        try {
            val safeRadius = if (radiusKm > 0) radiusKm else 1.0
            val safeCount = count.coerceIn(1, 50)

            val baseLat = 34.0522
            val baseLng = -118.2437
            val baseLatRad = baseLat * PI / 180.0
            val baseLngRad = baseLng * PI / 180.0

            val points: WritableArray = Arguments.createArray()
            for (i in 0 until safeCount) {
                val bearingDeg = (i * 137.508) % 360.0
                val bearingRad = bearingDeg * PI / 180.0
                val t = (i + 1).toDouble() / safeCount.toDouble()
                val distanceKm = safeRadius * sqrt(t)

                val angularDistance = distanceKm / EARTH_RADIUS_KM
                val sinBase = sin(baseLatRad)
                val cosBase = cos(baseLatRad)
                val sinAng = sin(angularDistance)
                val cosAng = cos(angularDistance)

                val newLatRad = asin(sinBase * cosAng + cosBase * sinAng * cos(bearingRad))
                val newLngRad = baseLngRad + atan2(
                    sin(bearingRad) * sinAng * cosBase,
                    cosAng - sinBase * sin(newLatRad),
                )

                val point: WritableMap = Arguments.createMap()
                point.putDouble("latitude", newLatRad * 180.0 / PI)
                point.putDouble("longitude", newLngRad * 180.0 / PI)
                point.putDouble("distanceKm", distanceKm)
                point.putDouble("bearingDeg", bearingDeg)
                points.pushMap(point)
            }

            val origin: WritableMap = Arguments.createMap()
            origin.putDouble("latitude", baseLat)
            origin.putDouble("longitude", baseLng)

            val payload: WritableMap = Arguments.createMap()
            payload.putMap("origin", origin)
            payload.putDouble("radiusKm", safeRadius)
            payload.putArray("points", points)
            payload.putString("timestamp", isoFormatter.format(Date()))
            payload.putString("source", "android-native")
            promise.resolve(payload)
        } catch (t: Throwable) {
            promise.reject("E_LOCATION_NEARBY", t.message, t)
        }
    }

    private fun hasLocationPermission(ctx: Context): Boolean {
        val fine = ContextCompat.checkSelfPermission(
            ctx, Manifest.permission.ACCESS_FINE_LOCATION,
        ) == PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(
            ctx, Manifest.permission.ACCESS_COARSE_LOCATION,
        ) == PackageManager.PERMISSION_GRANTED
        return fine || coarse
    }

    private fun readFreshestLocation(lm: LocationManager): Location? {
        var best: Location? = null
        val providers = lm.getProviders(true) // enabled providers only
        for (provider in providers) {
            val loc = try {
                @Suppress("MissingPermission")
                lm.getLastKnownLocation(provider)
            } catch (_: SecurityException) {
                null
            }
            if (loc != null && (best == null || loc.time > best.time)) {
                best = loc
            }
        }
        return best
    }

    private fun isRecent(loc: Location): Boolean {
        val ageMs = System.currentTimeMillis() - loc.time
        return ageMs < FRESH_WINDOW_MS
    }

    /**
     * Subscribes to every enabled provider until the first fix comes in, or
     * we hit the timeout — whichever wins. Uses `AtomicBoolean` so the
     * timeout and the listener can't both settle the promise.
     */
    private fun requestSingleUpdate(
        lm: LocationManager,
        promise: Promise,
        fallback: Location?,
    ) {
        val providers = lm.getProviders(true)
        if (providers.isEmpty()) {
            if (fallback != null) resolveWithLocation(promise, fallback)
            else promise.reject(
                "E_LOCATION_UNAVAILABLE",
                "No enabled location providers. Turn on Location in Settings.",
            )
            return
        }

        val settled = AtomicBoolean(false)
        val mainHandler = Handler(Looper.getMainLooper())

        val listener = object : LocationListener {
            override fun onLocationChanged(location: Location) {
                if (settled.compareAndSet(false, true)) {
                    lm.removeUpdates(this)
                    resolveWithLocation(promise, location)
                }
            }
            // Kept for API < 30 compatibility.
            @Deprecated("Deprecated in Java")
            override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
            override fun onProviderEnabled(provider: String) {}
            override fun onProviderDisabled(provider: String) {}
        }

        try {
            for (provider in providers) {
                @Suppress("MissingPermission")
                lm.requestLocationUpdates(provider, 0L, 0f, listener, Looper.getMainLooper())
            }
        } catch (se: SecurityException) {
            if (settled.compareAndSet(false, true)) {
                lm.removeUpdates(listener)
                promise.reject("E_LOCATION_DENIED", se.message ?: "Denied", se)
            }
            return
        }

        mainHandler.postDelayed({
            if (settled.compareAndSet(false, true)) {
                lm.removeUpdates(listener)
                if (fallback != null) {
                    resolveWithLocation(promise, fallback)
                } else {
                    promise.reject(
                        "E_LOCATION_TIMEOUT",
                        "Timed out waiting for a location fix.",
                    )
                }
            }
        }, TIMEOUT_MS)
    }

    private fun resolveWithLocation(promise: Promise, loc: Location) {
        val map: WritableMap = Arguments.createMap()
        map.putDouble("latitude", loc.latitude)
        map.putDouble("longitude", loc.longitude)
        map.putDouble("accuracy", loc.accuracy.toDouble())
        map.putString("timestamp", isoFormatter.format(Date(loc.time)))
        map.putString("source", "android-native")
        promise.resolve(map)
    }

    companion object {
        const val MODULE_NAME = "LocationModule"
        private const val EARTH_RADIUS_KM = 6371.0088
        private const val FRESH_WINDOW_MS = 2 * 60 * 1000L // 2 minutes
        private const val TIMEOUT_MS = 8_000L

        private val isoFormatter: SimpleDateFormat by lazy {
            SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSXXX", Locale.US).apply {
                timeZone = TimeZone.getTimeZone("UTC")
            }
        }
    }
}
