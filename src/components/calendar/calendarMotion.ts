import { Easing, FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

export const calendarEaseOut = Easing.bezier(0.23, 1, 0.32, 1);
export const calendarSheetEase = Easing.bezier(0.32, 0.72, 0, 1);
export const calendarEnter = FadeIn.duration(180).easing(calendarEaseOut).reduceMotion(ReduceMotion.System);
export const calendarExit = FadeOut.duration(140).easing(calendarEaseOut).reduceMotion(ReduceMotion.System);
export const returnSheet = {
  duration: 300,
  dampingRatio: 1,
  overshootClamping: true,
  reduceMotion: ReduceMotion.System,
};
export const releaseSheet = {
  duration: 240,
  easing: calendarSheetEase,
  reduceMotion: ReduceMotion.System,
};
