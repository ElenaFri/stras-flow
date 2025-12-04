import { use, useEffect, useState, useRef } from "react";
import { View, StyleSheet, Alert, TouchableOpacity, Animated } from "react-native";
import Toast from "react-native-toast-message";
import { Map } from "./src/components/Map";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocationTracking } from "./src/hooks/useLocationTracking";
import { useWebSocket } from "./src/hooks/useWebSocket";
import { LatLng } from "react-native-maps";
import { useModals } from "./src/hooks/useModals";
import { useMarkers } from "./src/hooks/useMarkers";
import { useEdition } from "./src/hooks/useEditionForm";
import { MarkerInputModal } from "./src/components/MarkerInputModal";
import { useImage } from "./src/hooks/useImage";
import { ListModal } from "./src/components/PointsListeModal";
import { ConnectionModal } from "./src/components/ConnectionModal";


export default function App() {
  
  const modals = useModals();
  const markers = useMarkers();
  const editions = useEdition({markers: markers.markers, setMarkers: markers.setMarkers, modals} );
  const image = useImage(editions.setImage);
  const { location } = useLocationTracking();
  const [tempCoordinate, setTempCoordinate] = useState<LatLng | null>(null);
  const [tokenInput, setTokenInput] = useState("");
  const { send: wsSend, connected: wsConnected } = useWebSocket("ws://172.20.10.8:8081", tokenInput);

  // location is provided by useLocationTracking
  useEffect(() => {
    if (!location) return;
    // placeholder: any logic that should run when location becomes available
  }, [location]);


  const handleSendData = () => {
    const markersSend  = markers.markers;
    if (!wsConnected) {
      Alert.alert("⚠️ Erreur", "WebSocket non connecté. Vérifiez votre réseau et votre token.");
      return;
    }

    if (markersSend.length === 0) {
      Alert.alert("ℹ️ Info", "Aucun point d'intérêt à envoyer.");
      return;
    }

    console.log("📡 Envoi de tous les markers...");

    markersSend.forEach((m) => {
      const payload = {
        operation: "create_poi",
        poi: {
          name: m.title,
          address: "",
          lat: m.coordinate.latitude,
          lon: m.coordinate.longitude,
          comment: m.description,
          photos: m.imageUri ? [m.imageUri] : [],
          orderIndex: null,
        },
        equipmentTypeId: 1,
      };

      wsSend(payload);
      console.log("📤 Point envoyé :", payload);
    });

    modals.setConnectionModalVisible(false);
    Toast.show({
      text1: "✅ Points envoyés avec succès !",
    });
  };
  // visible flag for the side/modal bar and animated values
  const [modalBarVisible, setModalBarVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(-300)).current;
  const hamburgerAnimValue = useRef(new Animated.Value(0)).current;

  /**
   * Démarre l'animation du bouton hamburger
   * Animation: translate de -80 (hors écran gauche) à 0 (position finale)
   * Durée: 400ms avec easing (spring)
   */
  const animateHamburgerIn = () => {
    Animated.spring(hamburgerAnimValue, {
      toValue: 0,
      useNativeDriver: true,
      friction: 6,
      tension: 40,
    }).start();
  };

  /**
   * Animation de sortie du bouton hamburger
   * Translate de 0 à -80 pour le faire disparaître à gauche
   */
  const animateHamburgerOut = () => {
    Animated.timing(hamburgerAnimValue, {
      toValue: -80,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };
  
  /**
   * Hook d'effet pour animer l'entrée/sortie du bouton hamburger
   * Déclenche l'animation selon l'état modalBarVisible
   */
  useEffect(() => {
    if (modalBarVisible) {
      animateHamburgerOut();
    } else {
      animateHamburgerIn();
    }
  }, [modalBarVisible]);


  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: modalBarVisible ? 0 : -300, // entre ou sort
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [modalBarVisible, slideAnim]);


  if (!location) return <View style={styles.center} />;

  return (
    <View style={{ flex: 1 }}>
      <Map
        setTempCoordinate={setTempCoordinate}
        markers={markers}
        modals={modals}
        editions={editions}
        location={location}
      />
      { !modals.modalListPointsVisible && 
        <TouchableOpacity style={styles.mapBarPoint} onPress={()=>modals.setModalListPointsVisible(true)}>
          <FontAwesome6 style={{left: 8}} name="bars" size={35} color="#8A33A6" />
        </TouchableOpacity> 
      }
      <ListModal modals={modals} markers={markers} slideAnim={slideAnim}/>
      <MarkerInputModal location={location} modals={modals} markers={markers} editions={editions} image={image} tempCoordinate={tempCoordinate} />
      <ConnectionModal modals={modals} tokenInput={tokenInput} setTokenInput={setTokenInput} wsConnected={wsConnected} markers={markers.markers} handleSendData={handleSendData} />
      <Toast />
    </View>
  );
}

const styles = StyleSheet.create({
  /** Conteneur principal - utilise layout flex pour couvrir tout l'écran */
  container: {
    flex: 1,
  },

  /** Conteneur de la vue carte - couvre tout l'écran sous la barre de statut */
  mapView: {
    flex: 1,
    marginTop: 31,
    width: "100%",
  },

  /** Dimensions de l'image du marker */
  markerImage: {
    width: 35,
    height: 35,
  },

  /** Positionnement du bouton de contrôle de la carte (générique) */
  mapButton: {
    position: "absolute",
    bottom: 30,
    right: 20,
    padding: 12,
  },

  /**
   * Bouton du menu hamburger (coin en haut à gauche)
   * Affiche l'icône des barres pour ouvrir le panneau de la liste des markers
   * Positionné en absolu en haut de l'écran
   */
  mapBarPoint: {
    top: 31,
    backgroundColor: "#C997EAE6",
    position: "absolute",
    width: "100%",
  },

  /** Contenu centré - utilisé pour les états de chargement/vide */
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  /** Bouton de recentrage - anime la carte vers la localisation de l'utilisateur */
  recenterButton: {
    position: "absolute",
    bottom: 45,
    left: 30,
    backgroundColor: "#C997EA",
    color: "#2E2E2E",
    borderRadius: 5,
    padding: 10,
  },

  /**
   * Conteneur de recouvrement du modal - fond sombre semi-transparent
   * Centre le contenu au milieu de l'écran
   */
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },

  /**
   * Boîte de contenu du modal - conteneur blanc arrondi pour le formulaire
   * Contient un remplissage et une largeur fixe pour la lisibilité
   */
  modalContent: {
    width: 300,
    backgroundColor: "white",
    padding: 20,
    borderRadius: 10,
  },

  /** Style du champ d'entrée de texte - bordure grise, coins arrondis */
  input: {
    borderWidth: 1,
    borderColor: "gray",
    borderRadius: 5,
    padding: 10,
    marginBottom: 10,
    marginLeft: 5,
    marginRight: 5,
  },

  /** Style du titre de section du modal - gras, légèrement plus grand */
  titleModal: {
    fontWeight: "bold",
    fontSize: 15,
    marginTop: 10,
    marginLeft: 5,
    marginBottom: 5,
  },

  /**
   * Conteneur du panneau latéral pour la liste des markers
   * Positionné en haut à gauche comme barre latérale étroite
   * Fond sombre partiellement transparent
   */
  modalBarContainer: {
    top: 60,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#C997EAE6",
    width: 120,
    height: "90%",
    padding: 20,
    borderRadius: 10,
  },

  /** Contenu du panneau latéral - fond blanc avec ombre */
  modalBarContent: {
    top: 60,
  },

  /** Élément de marker individuel dans la liste - texte centré avec remplissage */
  item: {
    padding: 10,
    alignItems: "center",
  },

  /**
   * Bouton de fermeture pour le panneau latéral - positionné au sommet
   * S'étire sur toute la largeur pour fermer facilement le panneau entier
   */
  mapCloseButton: {
    top: -35,
    left: 0,
    width: 360,
    backgroundColor: "#8A33A6",
    position: "absolute",
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  sidePanel: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 150,
    backgroundColor: "#C997EAE6",
    padding: 20,
  },
});
