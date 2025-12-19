// Version progressive - étape par étape pour identifier le crash
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

export default function App() {
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const steps = [
    { name: "Base OK", component: () => <Text style={styles.success}>✓ App de base fonctionne</Text> },
    { name: "Hooks", component: () => {
      try {
        const [test] = useState("test");
        return <Text style={styles.success}>✓ Hooks fonctionnent</Text>;
      } catch (e) {
        return <Text style={styles.error}>✗ Hooks échouent: {String(e)}</Text>;
      }
    }},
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
