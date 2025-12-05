import { StyleSheet, Button, View } from "react-native";

interface RecenterButtonProps
{
    onPress(): void
}

export const RecenterButton = ({ onPress }: RecenterButtonProps) =>
{
    return (
        <View style={style.recenterButton}>
            <Button title="Recentrer" onPress={onPress} />
        </View>
    )
}

const style = StyleSheet.create({
  recenterButton: {
    position: "absolute",
    bottom: 40,
    left: 30,
    backgroundColor: "white",
    borderRadius: 5,
    padding: 5,
  },
})