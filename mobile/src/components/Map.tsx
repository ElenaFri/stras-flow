import { useRef, useState, useEffect } from "react";
import { View, StyleSheet, Alert, Button, Image, TouchableOpacity, Modal, TextInput, Text } from "react-native";
import MapView, { MapPressEvent, Marker, Callout, Polyline, Polygon } from "react-native-maps";
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Ionicons } from '@expo/vector-icons';
import Toast from "react-native-toast-message";
import type { MarkerType, MapProps } from "../types";

/**
 * Calcule la distance en mètres entre deux points géographiques
 * Utilise la formule de Haversine pour obtenir la distance orthodromique
 * (distance la plus courte entre deux points à la surface d'une sphère)
 * 
 * @param {number} lat1 - Latitude du premier point (degrés)
 * @param {number} lon1 - Longitude du premier point (degrés)
 * @param {number} lat2 - Latitude du second point (degrés)
 * @param {number} lon2 - Longitude du second point (degrés)
 * @returns {number} Distance en mètres
 */
function getDistanceFromLatLonInMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  // Rayon moyen de la Terre en mètres
  const R = 6371000;
  
  // Convertir les différences de latitude et longitude en radians
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  
  // Formule de Haversine
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) *
    Math.sin(dLon/2) * Math.sin(dLon/2)
  ;
  
  // Calculer la distance en radians puis la convertir en mètres
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const d = R * c;
  return d;
}

/**
 * Composant Map principal
 * 
 * Responsabilités :
 * - Afficher la carte avec MapView
 * - Gérer l'ajout de points d'intérêt
 * - Afficher et gérer les markers existants
 * - Calculer et afficher les itinéraires (via OSRM)
 * - Suivre la position de l'utilisateur
 * - Permettre la modification/suppression de points
 * - Gérer les interactions utilisateur (clics, drag)
 * 
 * @param {MapProps} props - Props du composant
 * @returns {React.ReactElement} L'élément Map rendu
 */
const Map = ({ setTempCoordinate, location, addPoint, setAddPoint, setModalVisible, markers, setMarkers, onSendMarkers, onToggleAddPoint, onEditMarker, onDeleteMarker }: MapProps) => 
{
  // Références et états
  const mapRef = useRef<MapView>(null); // Référence à la carte pour les appels imperatifs (animate)
  const [routeCoordinates, setRouteCoordinates] = useState<{ latitude: number; longitude: number }[]>([]); // Coordonnées complètes du dernier itinéraire calculé
  const [remainingRoute, setRemainingRoute] = useState<{latitude:number, longitude:number}[]>([]); // Portion restante de l'itinéraire au fur et à mesure de la progression
  const visitedMarkersRef = useRef<Set<number>>(new Set()); // Ensemble des IDs de markers visités (pour ne notifier qu'une fois)
  const [selectedMarkerId, setSelectedMarkerId] = useState<number | null>(null); // ID du marker actuellement sélectionné pour afficher ses détails
  
  // Polygone représentant la zone d'Illkirch (bordures géographiques)
  const illkirchPolygon = [
      { latitude: 48.5282, longitude: 7.7140 },
      { latitude: 48.5285, longitude: 7.7355 },
      { latitude: 48.5145, longitude: 7.7410 },
      { latitude: 48.5085, longitude: 7.7260 },
      { latitude: 48.5175, longitude: 7.7080 },
    ];

  /**
   * Appelle l'API OSRM pour calculer un itinéraire entre plusieurs points
   * Utilise le service de routage public project-osrm.org
   */
  const fetchRoute = async (points: { latitude: number; longitude: number }[]) => 
  {
    // Validation : au minimum 2 points
    if (points.length < 2) return;

    try {
      // Construire la chaîne au format OSRM : "lon,lat;lon,lat;..."
      // NOTE : OSRM utilise (longitude, latitude), pas (latitude, longitude)
      const coordString = points
        .map((point) => `${point.longitude},${point.latitude}`)
        .join(";");

      console.log("URL demandée :", coordString);

      // Appel à l'API OSRM
      const url = `http://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`;

      const response = await fetch(url);
      const json = await response.json();

      if (json.routes && json.routes.length > 0) {
        // Extraire les coordonnées du premier itinéraire trouvé
        const coordinates = json.routes[0].geometry.coordinates;

        // Convertir du format GeoJSON [lon, lat] au format React Native Maps { latitude, longitude }
        const formattedCoords = coordinates.map((coord: number[]) => ({
          latitude: coord[1],
          longitude: coord[0],
        }));

        // Stocker l'itinéraire complet et initialiser la portion restante
        setRouteCoordinates(formattedCoords);
        setRemainingRoute(formattedCoords);
      }
    } 
    catch (error) 
    {
      console.error("Erreur OSRM:", error);
      Alert.alert("Erreur", "Impossible de tracer l'itinéraire");
    }
  };

  /**
   * Handler pour tracer un itinéraire entre la position actuelle et tous les markers
   * Valide que :
   * - L'utilisateur a une position (géolocalisation active)
   * - Il y a au moins un marker à visiter
   */
  const handleTraceAll = () => 
  {
    // Vérifier que nous avons la position de l'utilisateur
    if (!location) {
      Alert.alert("Erreur", "On attend votre géolocalisation...");
      return;
    }
    
    // Vérifier qu'il y a des markers à visiter
    if (markers.length === 0) {
      Alert.alert("Erreur", "Ajoutez des marqueurs sur la carte d'abord !");
      return;
    }

    // Construire le tableau de points : [Position actuelle, Marker 1, Marker 2, ...]
    // L'ordre est important car OSRM suit cet ordre
    const allPoints = [location, ...markers.map(m => m.coordinate)];

    // Appeler le service de routage
    fetchRoute(allPoints);
  };

  /**
   * Effect : Suivre la progression le long de l'itinéraire
   * Supprime les points de l'itinéraire déjà dépassés par l'utilisateur
   * Permet une meilleure visualisation du chemin restant
   */
  useEffect(() => {
    if (!location || remainingRoute.length === 0) return;

    // Trouver le premier point de l'itinéraire qui est loin de la position actuelle
    const threshold = 1; // 1 mètre de tolérance
    let indexToKeep = 0;
    
    for (let i = 0; i < remainingRoute.length; i++) {
      const point = remainingRoute[i];
      const distance = getDistanceFromLatLonInMeters(
        location.latitude, location.longitude,
        point.latitude, point.longitude
      );
      
      // Dès qu'on trouve un point à plus de 1m, on le garde et on ignore le reste avant
      if (distance > threshold) {
        indexToKeep = i;
        break;
      }
    }

    // Mettre à jour l'itinéraire restant (supprimer les points déjà passés)
    setRemainingRoute(prev => [...prev.slice(indexToKeep)]);
  }, [location]);

  /**
   * Effect : Détecter l'arrivée à un marker
   * Affiche un toast quand l'utilisateur arrive à moins de 10m d'un marker
   * Chaque marker ne notifie qu'une seule fois (suivi via visitedMarkersRef)
   */
  useEffect(() => {
    if (!location) return;

    // Vérifier chaque marker
    markers.forEach(marker => {
      // Ignorer si ce marker a déjà été visité
      if (visitedMarkersRef.current.has(marker.id)) return;

      // Calculer la distance entre l'utilisateur et le marker
      const distance = getDistanceFromLatLonInMeters(
        location.latitude,
        location.longitude,
        marker.coordinate.latitude,
        marker.coordinate.longitude
      );

      // Si suffisamment proche (10m), marquer comme visité et afficher notification
      const threshold = 10; // 10 mètres
      if (distance < threshold) {
        visitedMarkersRef.current.add(marker.id);
        Toast.show({
          text1: `Vous êtes arrivé au point "${marker.title}" !`,
        });
      }
    });
  }, [location, markers]);

  /**
   * Recentre la carte sur la position actuelle de l'utilisateur avec animation
   */
  const recenter = () => {
    if (!location || !mapRef.current) return;
    
    mapRef.current.animateToRegion(
      {
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      500 // Durée de l'animation en ms
    );
  };

  /**
   * Handler appelé quand l'utilisateur tape sur la carte
   * Si en mode "ajouter un point", capture les coordonnées et ouvre le modal
   */
  const handlePressMap = (e: MapPressEvent) => {
    // Vérifier que nous sommes en mode "ajouter un point"
    if (addPoint) {
      setModalVisible(true); // Ouvrir le modal de création
      setTempCoordinate(e.nativeEvent.coordinate); // Stocker les coordonnées du clic
      setAddPoint(false); // Quitter le mode "ajouter"
    }
  };

  // Rendu du composant
  return(
    <>
    {/* MapView : Composant principal de la carte */}
    <MapView
      ref={mapRef}
      style={styles.mapView}
      initialRegion={{
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }}
      showsUserLocation={false} // On affiche notre propre marker de position
      onPress={(e) => {handlePressMap(e)}}
    >
      {/* Polygone : Zone d'Illkirch en rouge */}
      <Polygon
        coordinates={illkirchPolygon}
        strokeColor="#737373"
        fillColor="#C997EA80"
        strokeWidth={2}
      />
      
      {/* Marker : Position actuelle de l'utilisateur */}
      <Marker coordinate={location}>
        {/* Cercle bleu représentant la position actuelle */}
        <View style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: "blue",
          borderWidth: 2,
          borderColor: "white"
        }} />
      </Marker>

      {/* Polyline : Trace l'itinéraire calculé par OSRM */}
      {remainingRoute.length > 0 && (
        <Polyline
          coordinates={remainingRoute}
          strokeColor="#0000FF"
          strokeWidth={6}
        />
      )}

      {/* Markers : Affiche tous les points d'intérêt */}
      {markers.map((marker) => 
        <Marker
          image={require("../../assets/carte.png")}
          key={marker.id}
          draggable // Permet de déplacer le marker en le glissant
          onDragEnd={(e) => {
            // Mettre à jour la position du marker après qu'il soit déplacé
            const newCoord = {
              latitude: e.nativeEvent.coordinate.latitude,
              longitude: e.nativeEvent.coordinate.longitude,
            };
            const newMarkers = markers.map(m =>
              m.id === marker.id ? { ...m, coordinate: newCoord } : m
            );     
            setMarkers(newMarkers);
          }}
          coordinate={marker.coordinate}
          onPress={() => setSelectedMarkerId(marker.id)} // Ouvrir le modal au clic
        />
      )}
    </MapView>

    {/* Contrôles et boutons d'action */}
    <TouchableOpacity style={styles.recenterButton} onPress={recenter}>
      <Text style={{color: "#FFFFFF"}}>Recentrer</Text>
    </TouchableOpacity>

    {/* Bouton pour tracer un itinéraire entre tous les points */}
    <TouchableOpacity style={styles.routesButton} onPress={handleTraceAll}>
      <MaterialCommunityIcons name="routes" size={50} color="#8A33A6" />
    </TouchableOpacity>

    {/* Bouton pour envoyer les données au serveur */}
    <TouchableOpacity style={styles.connectionButton} onPress={() => onSendMarkers?.()}>
      <Ionicons name="wifi" size={50} color="#8A33A6" />
    </TouchableOpacity>

    {/* Bouton pour ajouter un nouveau point */}
    <TouchableOpacity style={styles.plusButton} onPress={() => onToggleAddPoint?.()}>
      <Ionicons name="add-circle" size={50} color="#8A33A6" />
    </TouchableOpacity>

    {/* Modal : Affiche les détails d'un marker sélectionné */}
    {selectedMarkerId !== null && (
      <Modal
        visible={selectedMarkerId !== null}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.markerModalContent}>
            {/* Bouton de fermeture : croix en haut à droite */}
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setSelectedMarkerId(null)}
            >
              <Ionicons name="close" size={28} color="#333" />
            </TouchableOpacity>

            {markers.find(m => m.id === selectedMarkerId) && (
              <>
                {/* Titre du marker */}
                <Text style={{ fontWeight: "bold", fontSize: 18, marginBottom: 15 }}>
                  {markers.find(m => m.id === selectedMarkerId)?.title}
                </Text>
                
                {/* Afficher les coordonnées géographiques précises */}
                <Text style={styles.titleModal}>Coordonnées</Text>
                <Text style={{ marginLeft: 5, marginBottom: 10, fontSize: 12 }}>
                  {markers.find(m => m.id === selectedMarkerId)?.coordinate.latitude.toFixed(6)}, {markers.find(m => m.id === selectedMarkerId)?.coordinate.longitude.toFixed(6)}
                </Text>

                {/* Description du point d'intérêt */}
                <Text style={styles.titleModal}>Description</Text>
                <Text style={{ marginLeft: 5, marginBottom: 10 }}>
                  {markers.find(m => m.id === selectedMarkerId)?.description}
                </Text>

                {/* Afficher la photo si elle existe */}
                {markers.find(m => m.id === selectedMarkerId)?.imageUri && (
                  <>
                    <Text style={styles.titleModal}>Photo</Text>
                    <Image
                      source={{ uri: markers.find(m => m.id === selectedMarkerId)?.imageUri || "" }}
                      style={{
                        width: 150,
                        height: 100,
                        marginTop: 5,
                        alignSelf: "center",
                        borderRadius: 8,
                      }}
                    />
                  </>
                )}

                {/* Boutons d'action : Modifier et Supprimer */}
                <View style={{ flexDirection: "row", marginTop: 20, justifyContent: "space-around" }}>
                  {/* Bouton Modifier : ouvre le modal d'édition */}
                  <TouchableOpacity
                    style={{
                      backgroundColor: "#8A33A6",
                      paddingVertical: 10,
                      paddingHorizontal: 20,
                      borderRadius: 5,
                    }}
                    onPress={() => {
                      onEditMarker?.(selectedMarkerId);
                      setSelectedMarkerId(null); // Fermer ce modal
                    }}
                  >
                    <Text style={{ color: "white", fontWeight: "bold" }}>Modifier</Text>
                  </TouchableOpacity>

                  {/* Bouton Supprimer : supprime le marker avec confirmation */}
                  <TouchableOpacity
                    style={{
                      backgroundColor: "#D9534F",
                      paddingVertical: 10,
                      paddingHorizontal: 20,
                      borderRadius: 5,
                    }}
                    onPress={() => {
                      onDeleteMarker?.(selectedMarkerId);
                      setSelectedMarkerId(null); // Fermer ce modal
                    }}
                  >
                    <Text style={{ color: "white", fontWeight: "bold" }}>Supprimer</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    )}
    </>
  );
}

const styles = StyleSheet.create({
  // Conteneur principal de la carte (remplit tout l'espace disponible)
  mapView: {
    flex: 1,
    marginTop: 31, // Espacement par rapport au haut (status bar + header)
    width: "100%"
  },

  // Icône du marker (non utilisé actuellement)
  markerImage: {
    width: 35,
    height: 35
  },

  // Bouton pour recentrer la carte sur la position actuelle
  recenterButton: {
    position: "absolute",
    bottom: 40,
    left: 30,
    backgroundColor: "#8A33A6",
    borderRadius: 5,
    padding: 10,
  },

  // Bouton pour tracer un itinéraire entre les points
  routesButton: {
    position: "absolute",
    bottom: 47,
    right: 90,
  },

  // Bouton pour ajouter un nouveau point
  plusButton: {
    position: "absolute",
    bottom: 40,
    right: 30,
  },

  // Bouton pour envoyer les données au serveur
  connectionButton: {
    position: "absolute",
    bottom: 120,
    right: 30,
  },

  // Conteneur semi-transparent du modal (fond sombre)
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },

  // Contenu du modal des détails du marker
  markerModalContent: {
    width: 300,
    backgroundColor: "white",
    padding: 20,
    borderRadius: 10,
  },

  // Style pour les titres de sections dans les modals
  titleModal: {
    fontWeight: "bold",
    fontSize: 14,
    marginTop: 10,
    marginBottom: 5,
  },

  // Bouton de fermeture (croix) en haut à droite du modal
  closeButton: {
    position: "absolute",
    top: 5,
    right: 5,
    padding: 15, // Augmente la zone de clic
    borderRadius: 20,
  },
});

export default Map;
