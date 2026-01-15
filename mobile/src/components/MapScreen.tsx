import React, { useEffect, useState, useRef } from "react";
import { View, StyleSheet, Alert, TouchableOpacity, Animated, Text, ActivityIndicator } from "react-native";
import Toast from "react-native-toast-message";
import { Map } from "./Map";
import { MapErrorBoundary } from "../components/MapErrorBoundary";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocationTracking } from "../hooks/useLocationTracking";
import { LatLng } from "react-native-maps";
import { useModals } from "../hooks/useModals";
import { useMarkers } from "../hooks/useMarkers";
import { useEdition } from "../hooks/useEditionForm";
import { MarkerInputModal } from "../components/MarkerInputModal";
import { useImage } from "../hooks/useImage";
import { ListModal } from "../components/PointsListeModal";
import { ConnectionModal } from "../components/ConnectionModal";
import { useProject } from "../hooks/useProject";
import { ScannQrCode } from "../components/ScannerQrCode";
import { NavigationContainer } from '@react-navigation/native';
import BottomTabs from '../navigation/BottomTabs';

export default function MapScreen({ route, navigation }: any) {
  const modals = useModals();
  const projectHook = useProject();
  const markers = useMarkers();
  const mapRef = useRef<any>(null);
  

  const params = route.params;
  
  const targetLat = params?.targetLat;
  const targetLon = params?.targetLon;
  const currentLocation = params?.currentLocation;

  const editions = useEdition({
    markers: markers.markers,
    setMarkers: markers.setMarkers,
    modals,
  });

  const image = useImage(editions.setImage);
  const { location } = useLocationTracking();

  const [syncUrl, setSyncUrl] = useState<string | null>(null);
  const [tempCoordinate, setTempCoordinate] = useState<LatLng | null>(null);
  const [equipments, setEquipments] = useState<any[]>([]);


  useEffect(() => {
    if (targetLat !== undefined && targetLon !== undefined && currentLocation && mapRef.current) {
      // petit délai pour être sûr que la map est prête
      const timer = setTimeout(() => {
        mapRef.current.goToEquipment(targetLat, targetLon, currentLocation);
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [targetLat, targetLon, currentLocation]);

  // Charger les markers depuis les POIs du projet
  useEffect(() => {
    if (!projectHook.project) return;

    try {
      const allPoints = (projectHook.project.geometries || []).flatMap((g) => g.points || []);
      const markersProject = allPoints.map((point) => ({
        coordinate: { latitude: point.lat, longitude: point.lon },
        title: point.name,
        description: point.comment || "",
        id: point.id,
        imageUri: point.photos?.[0] ?? null,
      }));

      markers.setMarkers(markersProject);
    } catch (error) {
      console.error("Error loading project markers:", error);
    }
  }, [projectHook.project]);

  useEffect(() => {
    if (!projectHook.project) return;

    try {
      const extractedEquipments =
        projectHook.project.teams?.flatMap((team: any) =>
          team.plannings?.flatMap((planning: any) =>
            planning.actions
              ?.map((action: any) => action.equipment)
              .filter(Boolean)
          )
        ) || [];

      setEquipments(extractedEquipments);
    } catch (e) {
      console.error("Erreur extraction équipements :", e);
    }
  }, [projectHook.project]);

  const handleSendData = async () => {
    if (!syncUrl) {
      Alert.alert("Erreur", "Scannez d’abord le QR 'Recevoir les points'.");
      return;
    }
  
    const project = projectHook.project;
    if (!project) {
      Alert.alert("Erreur", "Aucun événement chargé.");
      return;
    }

    const geometryId = projectHook.geometries[0]?.id;
    if (!geometryId) {
      Alert.alert("Erreur", "Aucune géométrie disponible.");
      return;
    }
  
    try {
      for (const m of markers.markers) {
        const payload = {
          operation: "create_poi",
          eventId: project.id,
          geometryId,
          equipmentTypes: [],
          poi: {
            name: m.title,
            lat: m.coordinate.latitude,
            lon: m.coordinate.longitude,
            comment: m.description,
            photos: m.imageUri ? [m.imageUri] : [],
            orderIndex: null,
          },
        };
  
        
        console.log("🚀 PRÊT À ENVOYER CE POINT AU BACK :", JSON.stringify(payload, null, 2));
  
        
        const response = await fetch(syncUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
  
        console.log("📬 RÉPONSE BACK :", await response.text());
      }
  
      Toast.show({ text1: "POI envoyés avec succès !" });
      modals.setConnectionModalVisible(false);      
      // Vider les données du mobile après envoi réussi
      markers.setMarkers([]);
      projectHook.setProject(null);
      setSyncUrl(null);    } catch (err) {
      console.error("❌ Sync error:", err);
      Alert.alert("Erreur", "Impossible d’envoyer les points.");
    }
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
    if (modals.modalListPointsVisible) {
      animateHamburgerOut();  // cache le bouton
    } else {
      animateHamburgerIn();   // réaffiche le bouton
    }
  }, [modals.modalListPointsVisible]);


  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: modals.modalListPointsVisible ? 0 : -400,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [modals.modalListPointsVisible]);

  
  const handlePointPress = (point: any) => {
    if (mapRef.current) {
      mapRef.current.focusOnPoint({ lat: point.lat, lon: point.lon });
    }
  };
  

  if (!location) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#8A33A6" />
        <Text style={{ marginTop: 20, color: "#8A33A6" }}>Chargement de la position GPS...</Text>
        <Toast />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <MapErrorBoundary>
        <Map
          ref={mapRef}
          setTempCoordinate={setTempCoordinate}
          markers={markers}
          modals={modals}
          editions={editions}
          location={location}
          geometries={projectHook.geometries}
          equipments={equipments}
        />
      </MapErrorBoundary>

      <View style={styles.mapBarPoint}>
        <TouchableOpacity style={styles.burgerButton} onPress={() => modals.setModalListPointsVisible(true)}>
          <FontAwesome6 name="bars" size={35} color="#8A33A6" />
        </TouchableOpacity>
      </View>

      <ScannQrCode project={projectHook} setSyncUrl={setSyncUrl}  modals={modals} autoOpen={false} />
      <ConnectionModal modals={modals} markers={markers.markers} handleSendData={handleSendData}/>
      <ListModal modals={modals} markers={markers} slideAnim={slideAnim} onPointPress={handlePointPress}/>
      <MarkerInputModal location={location} modals={modals} markers={markers} editions={editions} image={image} tempCoordinate={tempCoordinate} />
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

  burgerButton: {
    left: 10,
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
});
