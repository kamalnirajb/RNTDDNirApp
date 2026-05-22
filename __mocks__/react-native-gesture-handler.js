// Minimal mock so gesture handler doesn't crash in Jest
const { View } = require('react-native');
export const GestureHandlerRootView = View;
export const PanGestureHandler = View;
export const TapGestureHandler = View;
export const ScrollView = View;
export const Swipeable = View;
export const DrawerLayout = View;
export default {};
