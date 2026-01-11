/**
 * Tests unitaires pour le service de calcul d'équipements
 * Pour exécuter : ts-node src/services/__tests__/equipmentCalculation.test.ts
 */

import { calculateEquipmentCount } from "../equipmentCalculation.service";

// Fonction helper pour les assertions
function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`❌ ÉCHEC: ${message}`);
  }
  console.log(`✓ ${message}`);
}

function assertApprox(actual: number, expected: number, tolerance: number, message: string) {
  const diff = Math.abs(actual - expected);
  if (diff > tolerance) {
    throw new Error(`❌ ÉCHEC: ${message} (attendu ~${expected}, obtenu ${actual})`);
  }
  console.log(`✓ ${message}`);
}

console.log("\n🧪 Tests du service de calcul d'équipements\n");

// Test 1: Ligne droite simple sans largeur
console.log("Test 1: Ligne droite simple (Place de l'Église - exemple simplifié)");
const test1 = calculateEquipmentCount({
  geometry: {
    type: "LineString",
    coordinates: [
      [7.7507, 48.5734],
      [7.7510, 48.5736]
    ]
  },
  equipmentTypeId: 1,
  equipmentSize: "2m"
});

assertApprox(test1.totalLength, 28, 5, "Longueur totale ~28m");
assert(test1.numberOfSegments === 1, "1 segment");
assert(test1.longitudinalCount === Math.ceil(test1.totalLength / 2), "Nombre d'équipements = ceil(longueur/2)");
assert(test1.lateralCount === 0, "Pas d'équipements latéraux sans largeur");
console.log(`  → ${test1.totalCount} équipements pour ${test1.totalLength}m\n`);

// Test 2: Avec largeur (Place de l'Église réel)
console.log("Test 2: Place de l'Église avec largeur de 4m");
const test2 = calculateEquipmentCount({
  geometry: {
    type: "LineString",
    coordinates: [
      [7.7507, 48.5734],
      [7.7510, 48.5736]
    ]
  },
  equipmentTypeId: 1,
  equipmentSize: "2m",
  width: 4
});

assert(test2.lateralCount === 2 * Math.ceil(4 / 2) * 1, "Équipements latéraux = 2 × ceil(4/2) × 1 segment = 4");
assert(test2.totalCount === test2.longitudinalCount + test2.lateralCount, "Total = longitudinal + latéral");
console.log(`  → Longitudinal: ${test2.longitudinalCount}, Latéral: ${test2.lateralCount}, Total: ${test2.totalCount}\n`);

// Test 3: Polyligne à 3 segments
console.log("Test 3: Polyligne avec 3 segments");
const test3 = calculateEquipmentCount({
  geometry: {
    type: "LineString",
    coordinates: [
      [7.7500, 48.5730],
      [7.7505, 48.5732],
      [7.7510, 48.5734],
      [7.7515, 48.5736]
    ]
  },
  equipmentTypeId: 1,
  equipmentSize: "2m",
  width: 4
});

assert(test3.numberOfSegments === 3, "3 segments");
assert(test3.lateralCount === 2 * Math.ceil(4 / 2) * 3, "Latéral multiplié par 3 segments");
console.log(`  → ${test3.numberOfSegments} segments, ${test3.totalCount} équipements total\n`);

// Test 4: Véhicules avec taille non-entière
console.log("Test 4: Véhicules de 9.35m");
const test4 = calculateEquipmentCount({
  geometry: {
    type: "LineString",
    coordinates: [
      [7.7500, 48.5730],
      [7.7550, 48.5740] // Distance plus longue
    ]
  },
  equipmentTypeId: 6,
  equipmentSize: "9.35m"
});

assert(test4.equipmentSizeMeters === 9.35, "Taille équipement = 9.35m");
assert(test4.longitudinalCount === Math.ceil(test4.totalLength / 9.35), "Calcul correct avec décimales");
console.log(`  → ${test4.totalLength}m ÷ 9.35m = ${test4.longitudinalCount} véhicules\n`);

// Test 5: Blocs béton 3D
console.log("Test 5: Blocs béton (dimension 3D)");
const test5 = calculateEquipmentCount({
  geometry: {
    type: "LineString",
    coordinates: [
      [7.7500, 48.5730],
      [7.7510, 48.5732]
    ]
  },
  equipmentTypeId: 2,
  equipmentSize: "0.6x0.6x1m"
});

assert(test5.equipmentSizeMeters === 1, "Dimension 3D: prend la dernière valeur (1m)");
console.log(`  → Taille extraite: ${test5.equipmentSizeMeters}m, Total: ${test5.totalCount} blocs\n`);

// Test 6: Cas limite - 2 points minimum
console.log("Test 6: Polyligne minimale (2 points)");
const test6 = calculateEquipmentCount({
  geometry: {
    type: "LineString",
    coordinates: [
      [7.7500, 48.5730],
      [7.7501, 48.5731]
    ]
  },
  equipmentTypeId: 1,
  equipmentSize: "2m"
});

assert(test6.numberOfSegments === 1, "1 segment pour 2 points");
assert(test6.totalLength > 0, "Distance calculée même pour courte distance");
console.log(`  → Distance: ${test6.totalLength}m\n`);

console.log("✅ Tous les tests sont passés avec succès!\n");
