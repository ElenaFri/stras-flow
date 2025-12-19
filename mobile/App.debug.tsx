// Version progressive - étape par étape pour identifier le crash
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

// Composant de test pour hooks
function HooksTest() {
  const [testState, setTestState] = useState("OK");
  const testRef = useRef("ref-ok");
  
  useEffect(() => {
    setTestState("effect-ok");
  }, []);
  
  return <Text style={styles.success}>✓ Hooks: {testState}, ref: {testRef.current}</Text>;
}

// Test import modules natifs
function LocationTest() {
  const [result, setResult] = useState("loading...");
  
  useEffect(() => {
    (async () => {
      try {
        const Location = require('expo-location');
        setResult("✓ expo-location importé");
      } catch (e) {
        setResult(`✗ Erreur: ${String(e)}`);
      }
    })();
  }, []);
  
  return <Text style={result.startsWith('✓') ? styles.success : styles.error}>{result}</Text>;
}

function CameraTest() {
  const [result, setResult] = useState("loading...");
  
  useEffect(() => {
    (async () => {
      try {
        const Camera = require('expo-camera');
        setResult("✓ expo-camera importé");
      } catch (e) {
        setResult(`✗ Erreur: ${String(e)}`);
      }
    })();
  }, []);
  
  return <Text style={result.startsWith('✓') ? styles.success : styles.error}>{result}</Text>;
}

function MapTest() {
  const [result, setResult] = useState("loading...");
  
  useEffect(() => {
    (async () => {
      try {
        const MapView = require('react-native-maps');
        setResult("✓ react-native-maps importé");
      } catch (e) {
        setResult(`✗ Erreur: ${String(e)}`);
      }
    })();
  }, []);
  
  return <Text style={result.startsWith('✓') ? styles.success : styles.error}>{result}</Text>;
}

export default function App() {
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const steps = [
    { name: "Base OK", component: () => <Text style={styles.success}>✓ App de base fonctionne</Text> },
    { name: "Hooks", component: () => <HooksTest /> },
    { name: "Location Module", component: () => <LocationTest /> },
    { name: "Camera Module", component: () => <CameraTest /> },
    { name: "Map Module", component: () => <MapTest /> },
  ];

  const nextStep = () => {
    try {
      if (step < steps.length - 1) {
        setStep(step + 1);
      }
    } catch (e) {
      setError(String(e));
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>StrasFlow Debug</Text>
        <Text style={styles.subtitle}>Étape {step + 1}/{steps.length}</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.stepInfo}>
          <Text style={styles.stepName}>{steps[step].name}</Text>
          {steps[step].component()}
        </View>

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>Erreur: {error}</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {step < steps.length - 1 && (
          <TouchableOpacity style={styles.button} onPress={nextStep}>
            <Text style={styles.buttonText}>Étape suivante</Text>
          </TouchableOpacity>
        )}
        {step === steps.length - 1 && (
          <Text style={styles.success}>✓ Tous les tests passent !</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    backgroundColor: '#8A33A6',
    padding: 20,
    paddingTop: 50,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    marginTop: 5,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  stepInfo: {
    marginBottom: 20,
  },
  stepName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  success: {
    color: '#27ae60',
    fontSize: 16,
    marginVertical: 5,
  },
  error: {
    color: '#e74c3c',
    fontSize: 16,
    marginVertical: 5,
  },
  errorBox: {
    backgroundColor: '#fee',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
  },
  errorText: {
    color: '#e74c3c',
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
  button: {
    backgroundColor: '#8A33A6',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
