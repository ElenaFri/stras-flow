import { StyleSheet, TouchableOpacity, View } from "react-native";
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

interface RouteButtonProps
{
    onPress(): void
}

export const RouteButton = ({onPress}: RouteButtonProps) =>
{
    return(
        <View style={style.routeButton}>
            <TouchableOpacity onPress={onPress}>
                <MaterialCommunityIcons name="routes" size={50} color="#8A33A6" />
            </TouchableOpacity>
        </View>
    )
}

const style = StyleSheet.create({
  // Bouton pour tracer un itinéraire entre les points
  routeButton: {
    position: "absolute",
    bottom: 47,
    right: 90,
  },
})