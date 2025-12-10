import { StyleSheet, Button, View } from "react-native";

interface RecenterButtonProps
{
    onPress(): void
}

export const RecenterButton = ({ onPress }: RecenterButtonProps) =>
{
    return (
        <View style={style.recenterButton}>
            <Button title="Recentrer" onPress={onPress} color="white" />
        </View>
    )
}

const style = StyleSheet.create({
  // Bouton pour recentrer la carte sur la position actuelle
  recenterButton: {
    position: "absolute",
    bottom: 40,
    left: 30,
    backgroundColor: "#8A33A6",
    borderRadius: 5,
    padding: 10,
  },
})