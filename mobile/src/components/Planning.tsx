// components/Planning.tsx
import React, { useState } from "react";
import { View, Text, TouchableOpacity, FlatList, StyleSheet, Alert } from "react-native";
import { ScannQrCode } from "./ScannerQrCode";
import { useProject } from "../hooks/useProject";
import { useModals } from "../hooks/useModals";

type Equipment = {
  id: string;
  name: string;
};

// Exemple de données
const pendingEquipments: Equipment[] = [
    { id: "1", name: "Équipement A" },
    { id: "2", name: "Équipement B" },
]; // vide pour tester le message
const placedEquipments: Equipment[] = [
  { id: "3", name: "Équipement C" },
  { id: "4", name: "Équipement D" },
];

export default function Planning() {
 const modals = useModals();
 const projectHook = useProject();

  const [activeTab, setActiveTab] = useState<"todo" | "history">("todo");
  const [showScanner, setShowScanner] = useState(false);
  const [syncUrl, setSyncUrl] = useState<string | null>(null);

  const renderItem = ({ item }: { item: Equipment }) => (
    <View style={styles.item}>
      <Text>{item.name}</Text>
      <TouchableOpacity
        style={styles.goButton}
        onPress={() => {}}
        >
        <Text style={styles.goButtonText}>Y aller</Text>
      </TouchableOpacity>
    </View>
  );

  const data = activeTab === "todo" ? pendingEquipments : placedEquipments;

  const handleScanQr = () => {
    setShowScanner(true);
  };

  return (
    <View style={styles.container}>
      {/* Header avec boutons pour changer de “menu” */}
      <View style={styles.tabHeader}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === "todo" && styles.activeTab]}
          onPress={() => setActiveTab("todo")}
        >
          <Text style={activeTab === "todo" ? styles.activeText : styles.inactiveText}>
            À faire
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === "history" && styles.activeTab]}
          onPress={() => setActiveTab("history")}
        >
          <Text style={activeTab === "history" ? styles.activeText : styles.inactiveText}>
            Historique
          </Text>
        </TouchableOpacity>
      </View>

      {/* Contenu */}
      {activeTab === "todo" && pendingEquipments.length === 0 && (
            <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Aucun équipement à placer.</Text>
            <Text style={styles.emptyText}>Vous pouvez scanner un QR code pour en ajouter.</Text>
            <TouchableOpacity style={styles.scanButton} onPress={() => setShowScanner(true)}>
                <Text style={styles.scanButtonText}>Scanner QR</Text>
            </TouchableOpacity>
            </View>
        )}

        {(activeTab === "todo" && pendingEquipments.length > 0) ||
        activeTab === "history" ? (
            <FlatList
            data={activeTab === "todo" ? pendingEquipments : placedEquipments}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={{ padding: 10 }}
            />
        ) : null}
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
    flexDirection: 'row',
    justifyContent: 'space-between', // pousse le texte à gauche et le bouton à droite
    alignItems: 'center',
    padding: 15,
    marginVertical: 5,
    backgroundColor: "#f3f3f3",
    borderRadius: 8,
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
    backgroundColor: '#8A33A6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  goButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});
