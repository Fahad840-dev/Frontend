import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function LivePulseDot({ color = "#00c389" }: { color?: string }) {
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0.85);

  useEffect(() => {
    scale.value = withRepeat(
      withTiming(2.1, { duration: 1800, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
    opacity.value = withRepeat(
      withTiming(0, { duration: 1800, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
  }, [opacity, scale]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <View style={styles.dotWrap}>
      <Animated.View
        style={[
          styles.dotRing,
          { borderColor: color },
          ringStyle,
        ]}
      />
      <View style={[styles.dotCore, { backgroundColor: color }]} />
    </View>
  );
}

export function BatterySohRing({ soh }: { soh: number }) {
  const radius = 27;
  const circumference = 2 * Math.PI * radius;

  const progress = useSharedValue(0);
  const orbitDeg = useSharedValue(0);
  const sweepOffset = useSharedValue(170);

  useEffect(() => {
    progress.value = 0;
    progress.value = withTiming(Math.max(0, Math.min(100, soh)) / 100, {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, soh]);

  useEffect(() => {
    orbitDeg.value = withRepeat(
      withTiming(360, { duration: 16000, easing: Easing.linear }),
      -1,
      false
    );
    sweepOffset.value = withRepeat(
      withTiming(0, { duration: 2600, easing: Easing.linear }),
      -1,
      false
    );
  }, [orbitDeg, sweepOffset]);

  const progressProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  const shimmerProps = useAnimatedProps(() => ({
    strokeDashoffset: sweepOffset.value,
  }));

  const orbitStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbitDeg.value}deg` }],
  }));

  return (
    <View style={styles.ringWrap}>
      <Animated.View style={[StyleSheet.absoluteFill, orbitStyle]}>
        <Svg width={68} height={68} viewBox="0 0 68 68">
          <Circle
            cx={34}
            cy={34}
            r={32}
            fill="none"
            stroke="rgba(0, 195, 137, 0.28)"
            strokeWidth={1.5}
            strokeDasharray="4 7"
          />
        </Svg>
      </Animated.View>

      <Svg
        width={68}
        height={68}
        viewBox="0 0 68 68"
        style={styles.ringSvg}
      >
        <Defs>
          <LinearGradient id="rnSohGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#00d696" />
            <Stop offset="100%" stopColor="#059669" />
          </LinearGradient>
        </Defs>
        <Circle
          cx={34}
          cy={34}
          r={radius}
          fill="none"
          stroke="#e2f5ee"
          strokeWidth={6}
        />
        <AnimatedCircle
          cx={34}
          cy={34}
          r={radius}
          fill="none"
          stroke="url(#rnSohGrad)"
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={`${circumference}`}
          animatedProps={progressProps}
        />
        <AnimatedCircle
          cx={34}
          cy={34}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.88)"
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeDasharray="18 152"
          animatedProps={shimmerProps}
        />
      </Svg>

      <View style={styles.ringCenter}>
        <Text style={styles.ringText}>{soh}%</Text>
      </View>
    </View>
  );
}

export function ThermalSparkline() {
  const shift = useSharedValue(0);
  const dotY = useSharedValue(0);

  useEffect(() => {
    shift.value = withRepeat(
      withTiming(-68, { duration: 3200, easing: Easing.linear }),
      -1,
      false
    );
    dotY.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 500, easing: Easing.inOut(Easing.ease) }),
        withTiming(3, { duration: 550, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 550, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [dotY, shift]);

  const trackStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shift.value }],
  }));

  const tracerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dotY.value }],
  }));

  return (
    <View style={styles.sparkBox}>
      <Animated.View style={[styles.sparkTrack, trackStyle]}>
        <Svg width={136} height={30} viewBox="0 0 200 30" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="rnThermalFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#00c389" stopOpacity={0.32} />
              <Stop offset="100%" stopColor="#00c389" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path
            d="M0 20 Q 12 18 20 19 T 36 10 T 48 22 T 64 14 T 82 15 T 100 20 Q 112 18 120 19 T 136 10 T 148 22 T 164 14 T 182 15 T 200 20 L 200 30 L 0 30 Z"
            fill="url(#rnThermalFill)"
          />
          <Path
            d="M0 20 Q 12 18 20 19 T 36 10 T 48 22 T 64 14 T 82 15 T 100 20 Q 112 18 120 19 T 136 10 T 148 22 T 164 14 T 182 15 T 200 20"
            fill="none"
            stroke="#00c389"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.tracer, styles.thermalTracer, tracerStyle]} />
    </View>
  );
}

export function CoilSparkline() {
  const shift = useSharedValue(0);
  const dotY = useSharedValue(0);

  useEffect(() => {
    shift.value = withRepeat(
      withTiming(-68, { duration: 4100, easing: Easing.linear }),
      -1,
      false
    );
    dotY.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 1025, easing: Easing.inOut(Easing.sin) }),
        withTiming(4, { duration: 1025, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [dotY, shift]);

  const trackStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shift.value }],
  }));

  const tracerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dotY.value }],
  }));

  return (
    <View style={[styles.sparkBox, styles.coilBox]}>
      <Animated.View style={[styles.sparkTrack, trackStyle]}>
        <Svg width={136} height={30} viewBox="0 0 200 30" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="rnCoilFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#0284c7" stopOpacity={0.28} />
              <Stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path
            d="M0 15 Q 12.5 5 25 15 T 50 15 T 75 15 T 100 15 Q 112.5 5 125 15 T 150 15 T 175 15 T 200 15 L 200 30 L 0 30 Z"
            fill="url(#rnCoilFill)"
          />
          <Path
            d="M0 15 Q 12.5 5 25 15 T 50 15 T 75 15 T 100 15 Q 112.5 5 125 15 T 150 15 T 175 15 T 200 15"
            fill="none"
            stroke="#0284c7"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.tracer, styles.coilTracer, tracerStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  dotWrap: {
    width: 10,
    height: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  dotCore: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  dotRing: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  ringWrap: {
    width: 68,
    height: 68,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  ringSvg: {
    transform: [{ rotate: "-90deg" }],
  },
  ringCenter: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  ringText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#065f46",
  },
  sparkBox: {
    width: 68,
    height: 30,
    borderRadius: 7,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e7f0ed",
    backgroundColor: "#f8fcfa",
    position: "relative",
  },
  coilBox: {
    backgroundColor: "#f6fbff",
    borderColor: "#e1eff7",
  },
  sparkTrack: {
    position: "absolute",
    left: 0,
    top: 0,
    width: 136,
    height: 30,
  },
  tracer: {
    position: "absolute",
    right: 7,
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  thermalTracer: {
    top: 12,
    backgroundColor: "#00c389",
  },
  coilTracer: {
    top: 12,
    backgroundColor: "#0284c7",
  },
});
