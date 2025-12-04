import React, { useEffect, useState, useRef } from "react";
import {
  FlatList,
  View,
  StyleSheet,
  Alert,
  Button,
  TouchableOpacity,
  Modal,
  TextInput,
  Text,
  Image,
  Animated,
} from "react-native";
import { Entypo } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import Toast from "react-native-toast-message";
import Map from "./src/components/Map";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocationTracking } from "./src/hooks/useLocationTracking";
import { useWebSocket } from "./src/hooks/useWebSocket";
import type { MarkerType } from "./src/types";


/**
 * Main App Component - Orchestrates the entire application
 *
 * Responsibilities:
 * - State management for markers (points of interest) collection
 * - Image picker functionality for capturing photos/gallery images
 * - Modal coordination (add point, connection, edit marker)
 * - WebSocket communication with backend server
 * - Integration of Map component with callbacks
 * - Marker lifecycle management (create, edit, delete)
 *
 * Key Features:
 * - Create new POI by tapping map after "Add Point" mode
 * - Send all markers to server via WebSocket connection
 * - Edit marker title, description, and photos
 * - Delete markers with confirmation dialog
 * - View list of all markers in side panel
 *
 * @component
 */
export default function App() {
  
  /** URI de l'image actuellement sélectionnée depuis la galerie ou caméra */
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  /** Contrôle la visibilité du modal "Ajouter un point" (créer un POI) */
  const [modalVisible, setModalVisible] = useState(false);
  
  /** Titre/nom du nouveau point en cours de création */
  const [textTitre, setTextTitre] = useState("");
  
  /** Description du nouveau point en cours de création */
  const [textDescription, setTextDescription] = useState("");
  
  /** Tableau de tous les markers créés (points d'intérêt) sur la carte */
  const [markers, setMarkers] = useState<MarkerType[]>([]);
  
  /** Localisation actuelle de l'utilisateur depuis le hook de géolocalisation */
  const { location } = useLocationTracking();
  
  /** Contrôle la visibilité du modal de la liste des markers (panneau latéral) */
  const [modalBarVisible, setModalBarVisible] = useState(false);
  
  /** État de basculement : true quand l'utilisateur est en mode "ajouter un point" (en attente du clic sur la carte) */
  const [addPoint, setAddPoint] = useState(false);
  
  /** Coordonnées temporaires du clic sur la carte lors de l'ajout d'un nouveau point */
  const [tempCoordinate, setTempCoordinate] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  
  /** Contrôle la visibilité du modal de connexion WebSocket */
  const [connectionModalVisible, setConnectionModalVisible] = useState(false);
  
  /** Token d'authentification entré par l'utilisateur pour la connexion WebSocket */
  const [tokenInput, setTokenInput] = useState("");
  
  /** Contrôle la visibilité du modal d'édition de marker */
  const [editModalVisible, setEditModalVisible] = useState(false);
  
  /** ID du marker actuellement en cours d'édition */
  const [editingMarkerId, setEditingMarkerId] = useState<number | null>(null);
  
  /** Titre en cours d'édition pour le marker actuel */
  const [editTitle, setEditTitle] = useState("");
  
  /** Description en cours d'édition pour le marker actuel */
  const [editDescription, setEditDescription] = useState("");
  
  /** URI de l'image en cours d'édition pour le marker actuel */
  const [editImage, setEditImage] = useState<string | null>(null);

  // ============================================================================
  // ANIMATION - Bouton Hamburger (translate X de gauche à droite)
  // ============================================================================
  
  /** Valeur animée pour la position X du bouton hamburger (0 à 80) */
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
  
  /**
   * Hook WebSocket qui gère la connexion au serveur backend
   * - URL: ws://172.20.10.8:8081 (serveur réseau local)
   * - Authentification: Token passé en paramètre de requête
   * - Retourne: fonction send() pour envoyer les payloads JSON, état connected boolean
   */
  const { send: wsSend, connected: wsConnected } = useWebSocket(
    "ws://172.20.10.8:8081",
    tokenInput
  );
  
  /**
   * Active le mode "Ajouter un point" et affiche un toast d'instruction
   * Quand l'utilisateur tape sur le bouton "+", cette fonction :
   * 1. Bascule l'état addPoint (true = en attente du clic sur la carte)
   * 2. Affiche un toast avec les instructions pour taper sur la carte
   */
  const showToast = () => {
    setAddPoint(!addPoint);
    Toast.show({
      text1: "Cliquer sur la map pour ajouter un point d'intérêt",
    });
  };

  // ============================================================================
  // EFFET - Suivi de la géolocalisation (Placeholder)
  // ============================================================================
  
  /**
   * Hook d'effet déclenché quand la localisation change
   * Actuellement un placeholder - toute logique qui doit s'exécuter quand la localisation devient disponible
   * peut être ajoutée ici (ex: recentrer la carte, afficher la confiance de localisation, etc.)
   */
  useEffect(() => {
    if (!location) return;
    // Placeholder: toute logique qui doit s'exécuter quand la localisation devient disponible
  }, [location]);

  const slideAnim = useRef(new Animated.Value(-300)).current; // panel caché à gauche

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: modalBarVisible ? 0 : -300, // entre ou sort
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [modalBarVisible, slideAnim]);

  // ============================================================================
  // HANDLER - Créer un nouveau point d'intérêt (POI)
  // ============================================================================
  
  /**
   * Crée un nouveau marker à partir des données du formulaire et l'ajoute au tableau des markers
   * Appelé quand l'utilisateur valide le modal "Ajouter un point"
   * 
   * Processus :
   * 1. Valide que la localisation et les coordonnées temporaires sont disponibles
   * 2. Crée un nouvel objet MarkerType avec :
   *    - coordonnées du clic sur la carte
   *    - titre, description depuis les entrées de texte
   *    - image depuis le sélecteur galerie/caméra
   *    - ID unique depuis le timestamp
   * 3. Ajoute le marker au tableau d'état
   * 4. Efface les entrées de formulaire et ferme le modal
   */
  const handleValidate = () => {
    if (!location || !tempCoordinate) return;

    const newMarker: MarkerType = {
      coordinate: tempCoordinate,
      title: textTitre,
      description: textDescription,
      imageUri: selectedImage,
      id: Date.now(),
    };

    setMarkers((prev) => [...prev, newMarker]);
    // Effacer l'état du formulaire
    setTextTitre("");
    setTextDescription("");
    setSelectedImage(null);
    setModalVisible(false);
  };

  // ============================================================================
  // HANDLER - Gestion de la connexion WebSocket
  // ============================================================================
  
  /**
   * Ouvre le modal de connexion/authentification
   * L'utilisateur entrera son token et confirmera la connexion au serveur WebSocket
   */
  const handleConnectionPress = () => {
    setConnectionModalVisible(true);
  };

  /**
   * Valide et envoie tous les markers au backend via WebSocket
   * 
   * Processus :
   * 1. Valide que WebSocket est connecté
   * 2. Valide que le tableau des markers n'est pas vide
   * 3. Boucle à travers chaque marker et envoie un payload create_poi
   * 4. Structure du payload :
   *    - operation: "create_poi"
   *    - poi: { name, address, lat, lon, comment, photos, orderIndex }
   *    - equipmentTypeId: 1
   * 5. Affiche un toast de succès après l'envoi complet
   * 
   * Gestion des erreurs :
   * - Alerte si WebSocket non connecté
   * - Alerte s'il n'y a pas de markers à envoyer
   */
  const handleSendData = () => {
    if (!wsConnected) {
      Alert.alert(
        "⚠️ Erreur",
        "WebSocket non connecté. Vérifiez votre réseau et votre token."
      );
      return;
    }

    if (markers.length === 0) {
      Alert.alert("ℹ️ Info", "Aucun point d'intérêt à envoyer.");
      return;
    }

    console.log("📡 Envoi de tous les markers...");

    markers.forEach((m) => {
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

    setConnectionModalVisible(false);
    Toast.show({
      text1: "✅ Points envoyés avec succès !",
    });
  };
  
  /**
   * Ouvre la galerie/photothèque et permet à l'utilisateur de sélectionner une image
   * Utilise la bibliothèque Expo ImagePicker avec le filtre MediaTypeOptions.Images
   * Définit l'état selectedImage sur l'URI de l'image choisie en cas de succès
   */
  async function pickImage() {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  }

  /**
   * Ouvre la caméra et permet à l'utilisateur de prendre une photo
   * Demande les permissions de caméra avant de lancer
   * Définit l'état selectedImage sur l'URI de l'image capturée en cas de succès
   * Affiche une alerte si la permission de caméra est refusée
   */
  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      alert("Permission caméra refusée !");
      return;
    }

    let result = await ImagePicker.launchCameraAsync({
      quality: 1,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  }
  
  /**
   * Ouvre le modal d'édition pour un marker spécifique
   * 
   * @param markerId - L'ID unique du marker à éditer
   * @see handleSaveEdit - Appelé après que l'utilisateur confirme les modifications
   * @see handleDeleteMarker - Appelé si l'utilisateur choisit de supprimer à la place
   */
  const openEditModal = (markerId: number) => {
    const marker = markers.find((m) => m.id === markerId);
    if (marker) {
      setEditingMarkerId(markerId);
      setEditTitle(marker.title);
      setEditDescription(marker.description);
      setEditImage(marker.imageUri);
      setEditModalVisible(true);
    }
  };

  /**
   * Enregistre les données du marker modifié dans le tableau des markers
   * Appelé quand l'utilisateur confirme les modifications dans le modal d'édition
   * 
   * Processus :
   * 1. Trouve le marker par ID dans le tableau des markers
   * 2. Met à jour le titre, la description et l'image
   * 3. Ferme le modal d'édition et efface l'état d'édition
   * 4. Affiche un toast de succès à l'utilisateur
   * 
   * @see openEditModal - Appelé avant cela quand l'utilisateur initie une édition
   */
  const handleSaveEdit = () => {
    if (!editingMarkerId) return;

    setMarkers((prev) =>
      prev.map((m) =>
        m.id === editingMarkerId
          ? {
              ...m,
              title: editTitle,
              description: editDescription,
              imageUri: editImage,
            }
          : m
      )
    );

    // Effacer l'état d'édition
    setEditModalVisible(false);
    setEditingMarkerId(null);
    setEditTitle("");
    setEditDescription("");
    setEditImage(null);
    Toast.show({
      text1: "✅ Point modifié avec succès !",
    });
  };

  /**
   * Supprime un marker avec confirmation de l'utilisateur
   * Affiche une boîte de dialogue d'alerte native demandant une confirmation avant la suppression
   * 
   * Processus :
   * 1. Affiche une alerte de confirmation avec les boutons "Annuler" et "Supprimer"
   * 2. En cas de confirmation, supprime le marker du tableau des markers
   * 3. Affiche une notification toast de suppression
   * 
   * @param markerId - L'ID unique du marker à supprimer
   */
  const handleDeleteMarker = (markerId: number) => {
    Alert.alert(
      "Supprimer le point",
      "Êtes-vous sûr de vouloir supprimer ce point ?",
      [
        { text: "Annuler", onPress: () => {} },
        {
          text: "Supprimer",
          onPress: () => {
            setMarkers((prev) => prev.filter((m) => m.id !== markerId));
            Toast.show({
              text1: "🗑️ Point supprimé",
            });
          },
          style: "destructive",
        },
      ]
    );
  };
  
  // Affiche une vue vide en attendant que la localisation soit acquise
  if (!location) return <View style={styles.center} />;
  
  return (
    <View style={{ flex: 1 }}>
      {/* COMPOSANT MAP - Carte interactive avec markers, itinéraires et contrôles
          Reçoit la localisation, les markers et les callbacks handlers
          Props: setTempCoordinate, markers, setMarkers, setModalVisible, location,
                 addPoint, setAddPoint, onSendMarkers, onToggleAddPoint, onEditMarker, onDeleteMarker */}
      <Map
        setTempCoordinate={setTempCoordinate}
        markers={markers}
        setMarkers={setMarkers}
        setModalVisible={setModalVisible}
        location={location}
        addPoint={addPoint}
        setAddPoint={setAddPoint}
        onSendMarkers={handleConnectionPress}
        onToggleAddPoint={showToast}
        onEditMarker={openEditModal}
        onDeleteMarker={handleDeleteMarker}
      />

      {/* MODAL DU PANNEAU LATÉRAL - Liste tous les markers créés dans une FlatList défilable
          Ouvert via le bouton "hamburger" en haut à gauche
          Affiche les titres des markers dans un menu latéral */}
      <Modal
        visible={modalBarVisible}
        animationType="fade"
        transparent={true}
      >
        {/* FOND TRANSPARENT QUI FERME LE PANEL SI ON CLIQUE DESSUS */}
        <TouchableOpacity 
          style={styles.overlay} 
          activeOpacity={1}
          onPress={() => setModalBarVisible(false)} 
        />

        {/* PANEL LATERAL */}
        <Animated.View 
          style={[
            styles.sidePanel,
            { transform: [{ translateX: slideAnim }] },
          ]}
        >
          <TouchableOpacity onPress={() => setModalBarVisible(false)}>
            <Entypo name="cross" size={35} color="#D9D9D9" />
          </TouchableOpacity>

          <FlatList
            data={markers}
            keyExtractor={(m) => m.id.toString()}
            renderItem={({ item }) => (
              <Text style={{ padding: 10, fontWeight: "bold" }}>{item.title}</Text>
            )}
          />
        </Animated.View>
      </Modal>

      {/* BOUTON MENU HAMBURGER - Affiché seulement quand le panneau latéral est fermé
          Taper ouvre modalBarVisible (FlatList des markers)
          Positionné en haut à gauche avec l'icône hamburger */}
      
      {!modalBarVisible && (
        <Animated.View
          style={[
            styles.mapBarPoint,
            { transform: [{ translateX: hamburgerAnimValue }] }
          ]}
        >
          <TouchableOpacity
            onPress={() => setModalBarVisible(true)}
          >
            <FontAwesome6 style={{ left: 8 }} name="bars" size={35} color="#8A33A6" />
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* MODAL D'AJOUT DE NOUVEAU POINT - Formulaire pour créer un nouveau POI
          Ouvert en tapant sur la carte en mode "ajouter un point"
          L'utilisateur entre: titre, description, photo (galerie/caméra) */}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 10 }}>
              Nouveau point
            </Text>

            {/* Affiche les coordonnées tapées pour que l'utilisateur puisse vérifier la localisation */}
            <Text>
              {tempCoordinate
                ? `${tempCoordinate.latitude}, ${tempCoordinate.longitude}`
                : ""}
            </Text>

            {/* Champ d'entrée du titre */}
            <Text style={styles.titleModal}>Titre</Text>
            <TextInput
              placeholder="Titre"
              value={textTitre}
              onChangeText={setTextTitre}
              style={styles.input}
            />

            {/* Champ d'entrée de la description */}
            <Text style={styles.titleModal}>Description</Text>
            <TextInput
              placeholder="Description"
              value={textDescription}
              onChangeText={setTextDescription}
              style={styles.input}
            />

            {/* Sélection de photo: boutons Galerie ou Caméra */}
            <Text style={styles.titleModal}>Photo</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Button title="Galerie" onPress={pickImage} />
              <Button title="Caméra" onPress={takePhoto} />
            </View>

            {/* Affiche un aperçu de l'image sélectionnée si disponible */}
            {selectedImage && (
              <Image
                source={{ uri: selectedImage }}
                style={{
                  width: 120,
                  height: 120,
                  marginTop: 15,
                  alignSelf: "center",
                  borderRadius: 10,
                }}
              />
            )}

            {/* Boutons d'action: Annuler et Valider */}
            <View
              style={{ flexDirection: "row", marginTop: 20, justifyContent: "flex-end" }}
            >
              {/* Bouton Annuler - ferme le modal sans enregistrer */}
              <TouchableOpacity
                style={{
                  borderWidth: 0.5,
                  borderColor: "#333",
                  borderRadius: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 15,
                }}
                onPress={() => setModalVisible(false)}
              >
                <Text style={{ color: "black", fontWeight: "bold" }}>Annuler</Text>
              </TouchableOpacity>
              <View style={{ width: 20 }} />

              {/* Bouton Valider - crée le marker et ferme le modal */}
              <TouchableOpacity
                style={{
                  borderWidth: 0.5,
                  backgroundColor: "#8A33A6",
                  borderColor: "#8A33A6",
                  borderRadius: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 15,
                }}
                onPress={() => handleValidate()}
              >
                <Text style={{ color: "white", fontWeight: "bold" }}>
                  Valider
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL DE CONNEXION/AUTHENTIFICATION - Entrée du token WebSocket et statut
          Ouvert en tapant le bouton de connexion (icône wifi) dans le composant Map
          L'utilisateur entre le token d'authentification pour se connecter au serveur backend
          Affiche l'état actuel de la connexion et le nombre de points à envoyer */}
      <Modal
        visible={connectionModalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 15 }}>
              Connexion au serveur
            </Text>

            {/* Section instructions */}
            <Text style={styles.titleModal}>Instructions</Text>
            <Text style={{ marginLeft: 5, marginBottom: 10, color: "#555" }}>
              Vous devez être connecté au bon réseau Wi-Fi pour envoyer les données au
              serveur.
            </Text>

            {/* Champ d'entrée du token pour l'authentification WebSocket */}
            <Text style={styles.titleModal}>Token de connexion</Text>
            <TextInput
              placeholder="Entrez votre token"
              value={tokenInput}
              onChangeText={setTokenInput}
              style={styles.input}
            />

            {/* Indicateur de statut montrant l'état de la connexion et le nombre de markers */}
            <View
              style={{
                marginTop: 15,
                padding: 10,
                backgroundColor: "#F0F0F0",
                borderRadius: 5,
              }}
            >
              {/* État actuel de la connexion WebSocket (🟢 connecté ou 🔴 déconnecté) */}
              <Text style={{ fontSize: 12, color: "#555" }}>
                <Text style={{ fontWeight: "bold" }}>État:</Text>{" "}
                {wsConnected ? "🟢 Connecté" : "🔴 Déconnecté"}
              </Text>
              {/* Nombre de markers en attente d'envoi au serveur */}
              <Text style={{ fontSize: 12, color: "#555", marginTop: 5 }}>
                <Text style={{ fontWeight: "bold" }}>Points à envoyer:</Text> {markers.length}
              </Text>
            </View>

            {/* Boutons d'action: Annuler et Envoyer */}
            <View
              style={{ flexDirection: "row", marginTop: 20, justifyContent: "flex-end" }}
            >
              {/* Bouton Annuler - ferme le modal sans envoyer */}
              <TouchableOpacity
                style={{
                  borderWidth: 0.5,
                  borderColor: "#333",
                  borderRadius: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 15,
                }}
                onPress={() => setConnectionModalVisible(false)}
              >
                <Text style={{ color: "black", fontWeight: "bold" }}>Annuler</Text>
              </TouchableOpacity>
              <View style={{ width: 20 }} />

              {/* Bouton Envoyer - envoie tous les markers via WebSocket */}
              {/* Le bouton est désactivé (grisé) si WebSocket n'est pas connecté */}
              <TouchableOpacity
                style={{
                  borderWidth: 0.5,
                  backgroundColor: wsConnected ? "#8A33A6" : "#CCC",
                  borderColor: wsConnected ? "#8A33A6" : "#CCC",
                  borderRadius: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 15,
                }}
                onPress={handleSendData}
                disabled={!wsConnected}
              >
                <Text style={{ color: "white", fontWeight: "bold" }}>
                  Envoyer
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL D'ÉDITION DE MARKER - Formulaire pour éditer un marker existant
          Ouvert en tapant sur un marker sur la carte ou via callback du composant Map
          L'utilisateur peut modifier: titre, description, photo */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 10 }}>
              Modifier le point
            </Text>

            {/* Champ d'entrée du titre */}
            <Text style={styles.titleModal}>Titre</Text>
            <TextInput
              placeholder="Titre"
              value={editTitle}
              onChangeText={setEditTitle}
              style={styles.input}
            />

            {/* Champ d'entrée de la description */}
            <Text style={styles.titleModal}>Description</Text>
            <TextInput
              placeholder="Description"
              value={editDescription}
              onChangeText={setEditDescription}
              style={styles.input}
            />

            {/* Sélection de photo: boutons Galerie ou Caméra */}
            <Text style={styles.titleModal}>Photo</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Button title="Galerie" onPress={pickImage} />
              <Button title="Caméra" onPress={takePhoto} />
            </View>

            {/* Affiche un aperçu de l'image sélectionnée si disponible */}
            {editImage && (
              <Image
                source={{ uri: editImage }}
                style={{
                  width: 120,
                  height: 120,
                  marginTop: 15,
                  alignSelf: "center",
                  borderRadius: 10,
                }}
              />
            )}

            {/* Boutons d'action: Annuler et Enregistrer */}
            <View
              style={{ flexDirection: "row", marginTop: 20, justifyContent: "flex-end" }}
            >
              {/* Bouton Annuler - ferme le modal sans enregistrer */}
              <TouchableOpacity
                style={{
                  borderWidth: 0.5,
                  borderColor: "#333",
                  borderRadius: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 15,
                }}
                onPress={() => {
                  setEditModalVisible(false);
                  setEditingMarkerId(null);
                  setEditTitle("");
                  setEditDescription("");
                  setEditImage(null);
                }}
              >
                <Text style={{ color: "black", fontWeight: "bold" }}>Annuler</Text>
              </TouchableOpacity>
              <View style={{ width: 20 }} />

              {/* Bouton Enregistrer - valide les modifications du marker */}
              <TouchableOpacity
                style={{
                  borderWidth: 0.5,
                  backgroundColor: "#8A33A6",
                  borderColor: "#8A33A6",
                  borderRadius: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 15,
                }}
                onPress={handleSaveEdit}
              >
                <Text style={{ color: "white", fontWeight: "bold" }}>
                  Enregistrer
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Composant de notification Toast - affiche les messages temporaires */}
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
    backgroundColor: "#C997EAE6",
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
