import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Planning from '../components/Planning';
import { Ionicons } from '@expo/vector-icons';
import MapScreen from '../components/MapScreen';

const Tab = createBottomTabNavigator();

export default function BottomTabs() {
  return (
    <Tab.Navigator
      id="BottomTabs"
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
        let icon;
        if (route.name === 'Carte') icon = 'map';
        if (route.name === 'Planning') icon = 'person';
        return <Ionicons name={icon} size={size} color={color} />;
        },
        headerShown: false,
        tabBarStyle: {
        backgroundColor: '#fff',
        borderTopColor: '#ccc',
        borderTopWidth: 1,
        height: 60,          // exemple de hauteur
        paddingBottom: 5,    // petit padding en bas
        },
        tabBarActiveTintColor: '#8A33A6',  // couleur icône active
        tabBarInactiveTintColor: '#999',   // couleur icône inactive
    })}
        >
      <Tab.Screen name="Carte" component={MapScreen} />
      <Tab.Screen name="Planning" component={Planning} />
    </Tab.Navigator>
  );
}

const styles = {
  tabBar: {
    backgroundColor: '#fff',
    borderTopColor: '#ccc',
    borderTopWidth: 1,
  },
};
