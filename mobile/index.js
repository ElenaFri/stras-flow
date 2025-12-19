import { registerRootComponent } from 'expo';

// Version simplifiée pour debug le crash
import App from './App.simple';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
