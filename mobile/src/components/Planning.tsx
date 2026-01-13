// components/Planning.tsx
import React, { useState } from "react";
import { View, Text, TouchableOpacity, FlatList, StyleSheet, Alert } from "react-native";
import { ScannQrCode } from "./ScannerQrCode";
import { useProject } from "../hooks/useProject";
import { useModals } from "../hooks/useModals";
import { Geometry } from "../types";

export default function Planning() {
  const modals = useModals();
  const projectHook = useProject();

  const [activeTab, setActiveTab] = useState<"A faire" | "Historique" >("A faire");
  const [showScanner, setShowScanner] = useState(false);
  const [syncUrl, setSyncUrl] = useState<string | null>(null);

  const renderItem = ({ item }: { item: Geometry }) => (
    <View style={styles.item}>
      <View style={styles.itemContent}>
        <View
          style={[
            styles.typeTag,
            {
              backgroundColor: item.color || "#8A33A6",
            },
          ]}
        >
          <Text style={styles.typeTagText}>{item.type}</Text>
        </View>
        <Text style={styles.itemName}>{item.name}</Text>
      </View>
      <TouchableOpacity 
        style={styles.goButton} 
        onPress={() => {
          console.log("🔍 Clic sur Détail pour géométrie:", item);
          projectHook.setSelectedGeometry(item);
        }}
      >
        <Text style={styles.goButtonText}>Détail</Text>
      </TouchableOpacity>
    </View>
  );

  const getFilteredGeometries = () => {
    if (activeTab === "A faire") return projectHook.geometries;
    if (activeTab === "Historique")
        return projectHook.geometries.filter((geom) => geom.type === "ZONE");
  };

  const filteredData = getFilteredGeometries();
  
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
          keyExtractor={(item) => item.id.toString()}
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
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    marginVertical: 5,
    backgroundColor: "#f3f3f3",
    borderRadius: 8,
  },
  itemContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
  },
  typeTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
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
    backgroundColor: "#8A33A6",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  goButtonText: {
    color: "#fff",
    fontWeight: "bold",
  },
});
