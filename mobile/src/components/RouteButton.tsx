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
                <MaterialCommunityIcons name="routes" size={60} color="#D8B51E" />
            </TouchableOpacity>
        </View>
    )
}

const style = StyleSheet.create({
  routeButton: {
    position: "absolute",
    bottom: 47,
    right: 100,
  },
})