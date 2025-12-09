import { StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";


interface PlusButtonProps
{
    onPress(): void
}

const PlusButton = ({onPress}: PlusButtonProps) =>
{
    return(
        <TouchableOpacity style={styles.plusButton} onPress={onPress}>
            <Ionicons name="add-circle" size={60} color="#D8B51E" />
        </TouchableOpacity>
    )
}
export default PlusButton;

const styles = StyleSheet.create({
    plusButton: {
    position: "absolute",
    bottom: 40,
    right: 30,
  },
})
