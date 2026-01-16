// mobile/App.tsx
import React, { useEffect, useState, useRef } from "react";
import { View, StyleSheet, Alert, TouchableOpacity, Animated, Text, ActivityIndicator } from "react-native";
import Toast from "react-native-toast-message";
import { Map } from "./src/components/Map";
import { MapErrorBoundary } from "./src/components/MapErrorBoundary";
import { FontAwesome6 } from "@expo/vector-icons";
import { useLocationTracking } from "./src/hooks/useLocationTracking";
import { LatLng } from "react-native-maps";
import { useModals } from "./src/hooks/useModals";
import { useMarkers } from "./src/hooks/useMarkers";
import { useEdition } from "./src/hooks/useEditionForm";
import { MarkerInputModal } from "./src/components/MarkerInputModal";
import { useImage } from "./src/hooks/useImage";
import { ListModal } from "./src/components/PointsListeModal";
import { ConnectionModal } from "./src/components/ConnectionModal";
import { useProject } from "./src/hooks/useProject";
import { ScannQrCode } from "./src/components/ScannerQrCode";
import { NavigationContainer } from '@react-navigation/native';
import BottomTabs from './src/navigation/BottomTabs';

export default function App() {
  return (
    <NavigationContainer>
      <BottomTabs />
    </NavigationContainer>
  );
}
  