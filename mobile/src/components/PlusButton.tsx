import { View, StyleSheet, Alert, Button, Image, TouchableOpacity, Modal, TextInput, Text } from "react-native";
import Entypo from '@expo/vector-icons/Entypo';


interface PlusButtonProps
{
    onPress(): void
}

const PlusButton = ({onPress}: PlusButtonProps) =>
{
    return(
        <TouchableOpacity style={styles.plusButton} onPress={onPress}>
            <Entypo name="circle-with-plus" size={24} color="blue" />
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
