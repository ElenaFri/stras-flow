// components/Planning.tsx
import React, { useState, useEffect, useRef } from "react";
import { View, Text, TouchableOpacity, FlatList, StyleSheet, Alert } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { ScannQrCode } from "./ScannerQrCode";
import { useProject } from "../hooks/useProject";
import { useModals } from "../hooks/useModals";
import { PlacedEquipment } from "../types";
import { getEquipmentTimings, formatEquipmentTimings, getEquipmentStatus, getNextRelevantAction, formatActionDateTime, getActionsFromEquipments, ActionDisplayItem } from "../utils/equipmentHelpers";
import { FontAwesome, FontAwesome6 } from "@expo/vector-icons";
import { useNavigation } from '@react-navigation/native';



export default function Planning() {
  const modals = useModals();
  const projectHook = useProject();
  const mapRef = useRef<any>(null);
  const navigation = useNavigation<any>();

  const [activeTab, setActiveTab] = useState<"A faire" | "Historique" >("A faire");
  const [showScanner, setShowScanner] = useState(false);
  const [syncUrl, setSyncUrl] = useState<string | null>(null);
  const [actions, setActions] = useState<ActionDisplayItem[]>([]);
  const [historiqueActions, setHistoriqueActions] = useState<ActionDisplayItem[]>([]);


  useEffect(() => {
    if (!projectHook.project) return;

    setHistoriqueActions([]);
    setActiveTab("A faire");
  }, [projectHook.project?.id]);

  useEffect(() => {
    if (!projectHook.project) return;
    if (projectHook.equipments.length === 0) return;

    const nouvellesActions = getActionsFromEquipments(
      projectHook.equipments,
      "A faire"
    );

    setActions(nouvellesActions);
  }, [projectHook.equipments]);








  const validateAction = (actionToValidate: ActionDisplayItem) => {
    // Mettre à jour la date dans le projet
    projectHook.updateEquipmentAction(
      Number(actionToValidate.equipment.id),
      actionToValidate.actionType
    );

    // ➜ Historique
    setHistoriqueActions(prev => [actionToValidate, ...prev]);

    // ➜ Retirer uniquement cette action spécifique
    setActions(prev =>
      prev.filter(
        a =>
          a.id !== actionToValidate.id // identifiant unique
      )
    );
  };





  
  const renderItem = ({ item }: { item: ActionDisplayItem }) => {
    const iconName = item.actionType === "INSTALL" ? "traffic-cone" : "selection-remove";
    const iconColor = item.actionType === "INSTALL" ? "#4CAF50" : "#FF6B6B";
    const actionLabel = item.actionType === "INSTALL" ? "Pose" : "Dépose";

    return (
      <View style={styles.item}>
        <View style={styles.actionIcon}>
          <MaterialCommunityIcons
            name={iconName} 
            size={26} 
            color={iconColor}
          />
        </View>
        
        <View style={styles.itemContent}>
          <View
            style={[
              styles.typeTag,
              {
                backgroundColor: iconColor,
              },
            ]}
          >
            <Text style={styles.typeTagText}>{actionLabel}</Text>
          </View>
          <Text style={styles.itemName}>{item.equipmentName}</Text>
          <Text style={styles.itemSubText}>{item.equipmentElements} éléments</Text>
          <Text style={styles.itemTime}>{formatActionDateTime(item.date)}</Text>
        </View>
        
        {activeTab === "A faire" && (
          <TouchableOpacity
            style={[styles.goButton, { backgroundColor: "#4CAF50" }]}
            onPress={() => validateAction(item)}
          >
            <Text style={styles.goButtonText}>Valider</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity 
          style={styles.goButton}
          onPress={() => {
            if (!projectHook.location) {
              Alert.alert("Erreur", "Position actuelle introuvable !");
              return;
            }
            navigation.navigate("Carte", {
              targetLat: item.equipment.lat,
              targetLon: item.equipment.lon,
              currentLocation: projectHook.location,
            });
          }}>
          <Text style={styles.goButtonText}>Y aller</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const getFilteredActions = () => {
    return activeTab === "A faire" ? actions : historiqueActions;
  };


  const filteredData = getFilteredActions();
  
  return (
    <View style={styles.container}>
      {/* Header avec boutons pour changer de “menu” */}
      <View style={styles.tabHeader}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === "A faire" && styles.activeTab]}
          onPress={() => setActiveTab("A faire")}
        >
          <Text style={activeTab === "A faire" ? styles.activeText : styles.inactiveText}>
            A faire
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === "Historique" && styles.activeTab]}
          onPress={() => setActiveTab("Historique")}
        >
          <Text style={activeTab === "Historique" ? styles.activeText : styles.inactiveText}>
            Historique
          </Text>
        </TouchableOpacity>
      </View>

      {/* Contenu */}
      {projectHook.project && filteredData.length === 0 && (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Aucun élément de ce type.</Text>
          <Text style={styles.emptyText}>Scannez un QR code pour charger un événement.</Text>
          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => setShowScanner(true)}
          >
            <Text style={styles.scanButtonText}>Scanner QR</Text>
          </TouchableOpacity>
        </View>
      )}

      {!projectHook.project && projectHook.geometries.length === 0 && (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Aucun projet chargé.</Text>
          <Text style={styles.emptyText}>Scannez un QR code pour charger un événement.</Text>
          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => setShowScanner(true)}
          >
            <Text style={styles.scanButtonText}>Scanner QR</Text>
          </TouchableOpacity>
        </View>
      )}

      {filteredData.length > 0 && (
        <FlatList
          data={filteredData}
          keyExtractor={(item) =>
            `${item.equipment.id}-${item.actionType}`
          }
          renderItem={renderItem}
          contentContainerStyle={{ padding: 10 }}
        />
      )}
      {showScanner && (
        <ScannQrCode
          project={projectHook}
          setSyncUrl={setSyncUrl}
          modals={modals}
          autoOpen={true}
          onClose={() => setShowScanner(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  tabHeader: { flexDirection: "row", justifyContent: "space-around", marginTop: 60 },
  tabButton: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 10 },
  activeTab: { backgroundColor: "#8A33A6" },
  activeText: { color: "#fff", fontWeight: "bold" },
  inactiveText: { color: "#8A33A6", fontWeight: "bold" },
  item: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    marginVertical: 6,
    backgroundColor: "#f3f3f3",
    borderRadius: 12,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#EAEAEA",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
    marginLeft: 5,
  },
  itemContent: {
    flex: 1,
    flexDirection: "column",
  },
  itemName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 2,
  },
  itemSubText: {
    fontSize: 13,
    color: "#666",
    marginBottom: 2,
  },
  itemTime: {
    fontSize: 12,
    color: "#8A33A6",
    fontWeight: "600",
  },
  typeTag: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  typeTagText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    marginBottom: 10,
    textAlign: "center",
  },
  scanButton: {
    backgroundColor: "#8A33A6",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  scanButtonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  goButton: {
    alignSelf: "center",
    backgroundColor: "#8A33A6",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 10,
  },
  goButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 13,
  },
});
