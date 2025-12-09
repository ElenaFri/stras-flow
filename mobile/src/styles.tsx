import { StyleSheet } from "react-native";


export const styles = StyleSheet.create({
  container: {
    flex: 1,

  },
  mapView: {
    flex: 1,
    marginTop: 31,
    width: "100%"
  },
  markerImage: {
    width: 35,
    height: 35
  },
  mapButton: {
    position: "absolute",
    bottom: 30,      
    right: 20,      
    padding: 12,
  },
  mapBarPoint: {
    top: 30,
    backgroundColor: "rgba(132, 127, 127, 1)",
    position: "absolute",
    width: "100%"
  },
    center: { flex: 1, justifyContent: "center", alignItems: "center" },
  
  recenterButton: {
    position: "absolute",
    bottom: 45,
    left: 30,
    backgroundColor: "#C997EA",
    borderRadius: 5,
    padding: 10,
  },
  modalContainer: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center", 
    backgroundColor: "rgba(0,0,0,0.5)" 
  },
  modalContent: { 
    width: 300, 
    backgroundColor: "white", 
    padding: 20, 
    borderRadius: 10 
  },
  input: { 
    borderWidth: 1, 
    borderColor: "gray", 
    borderRadius: 5, 
    padding: 10,
    marginBottom: 10,
    marginLeft: 5,
    marginRight: 5
  },
  titleModal: {
    fontWeight: "bold", 
    fontSize: 15,
    marginTop: 10,
    marginLeft: 5,
    marginBottom: 5
  },
  modalBarContainer: {
      top: 50,
      justifyContent: "center", 
      alignItems: "center", 
      backgroundColor: "rgba(132, 127, 127, 0.8)" ,
      width: 120, 
      height: "90%",
      padding: 20, 
      borderRadius: 10    
  },
  item: {
    padding: 10,
    alignItems: 'center',
  },
  mapCloseButton: {
    top: -52,
    left: 0,
    width: 360,
    backgroundColor: "rgba(132, 127, 127, 1)",
    position: "absolute",
  }
});


export const stylesMap = StyleSheet.create({
  mapView: {
    flex: 1,
    marginTop: 31,
    width: "100%"
  },
  markerImage: {
    width: 35,
    height: 35
  },
  recenterButton: {
    position: "absolute",
    bottom: 40,
    left: 30,
    backgroundColor: "white",
    borderRadius: 5,
    padding: 5,
  },
  routesButton: {
    position: "absolute",
    bottom: 47,
    right: 100,
  },
  plusButton: {
    position: "absolute",
    bottom: 40,
    right: 30,
  },
  connectionButton: {
    position: "absolute",
    bottom: 120,
    right: 30,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  markerModalContent: {
    width: 300,
    backgroundColor: "white",
    padding: 20,
    borderRadius: 10,
  },
  titleModal: {
    fontWeight: "bold",
    fontSize: 14,
    marginTop: 10,
    marginBottom: 5,
  },
  closeButton: {
    position: "absolute",
    top: 5,
    right: 5,
    padding: 15, 
    borderRadius: 20,
  },
});