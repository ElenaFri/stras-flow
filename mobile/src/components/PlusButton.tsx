import { StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

/**
 * Props pour le composant PlusButton
 */
interface PlusButtonProps {
  onPress(): void; // Callback appelé quand l'utilisateur tape le bouton
}

/**
 * Composant bouton "Plus" réutilisable
 * Affiche une icône cercle avec un "+" et permet une action au clic
 * 
 * Actuellement utilisé dans Map.tsx pour ajouter de nouveaux points
 * 
 * @param {PlusButtonProps} props - Les props du composant
 * @returns {React.ReactElement} L'élément TouchableOpacity rendu
 * 
 * @example
 * <PlusButton onPress={() => console.log("Ajouter un point")} />
 */

const PlusButton = ({onPress}: PlusButtonProps) =>
{
    return(
        <TouchableOpacity style={styles.plusButton} onPress={onPress}>
            <Ionicons name="add-circle" size={50} color="#8A33A6" />
        </TouchableOpacity>
    )
}
export default PlusButton;

const styles = StyleSheet.create({
  // Positionnement absolu en bas à droite de l'écran
  // Utilisé pour un accès rapide du pouce en mode portrait
  plusButton: {
    position: "absolute",
    bottom: 40,
    right: 30,
  },
});
