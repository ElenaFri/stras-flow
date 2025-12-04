import { StyleSheet, TouchableOpacity } from "react-native";
import Entypo from '@expo/vector-icons/Entypo';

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
const PlusButton = ({ onPress }: PlusButtonProps) => {
  return (
    <TouchableOpacity style={styles.plusButton} onPress={onPress}>
      {/* Icône Entypo : cercle avec un plus dedans */}
      <Entypo name="circle-with-plus" size={24} color="blue" />
    </TouchableOpacity>
  );
};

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
