import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { parseOcrResult } from '../utils/ocrParser';
import { MaterialCommunityIcons } from '@expo/vector-icons';

let recognizeText = null;
try {
  recognizeText = require('expo-mlkit-ocr').recognizeText;
} catch (e) {
  console.warn("expo-mlkit-ocr not available. Are you in Expo Go?");
}

export default function LiveOcrScanner({ visible, onClose, onScanSuccess }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanning, setIsScanning] = useState(false);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const isScanningRef = useRef(false);
  const cameraRef = useRef(null);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (visible && permission && permission.granted) {
      startScanning();
    } else {
      stopScanning();
    }
    return () => stopScanning();
  }, [visible, permission]);

  const startScanning = () => {
    if (isScanningRef.current) return;
    isScanningRef.current = true;
    setIsScanning(true);
    scanLoop();
  };

  const stopScanning = () => {
    isScanningRef.current = false;
    setIsScanning(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const scanLoop = async () => {
    if (!isScanningRef.current) return;

    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8, // Daha net resim OCR başarısını artırır
          skipProcessing: true, // Daha hızlı çekim ve saf görüntü
          base64: false
        });
        
        if (photo && photo.uri && isScanningRef.current) {
          if (!recognizeText) {
            console.warn("OCR is not supported in this environment");
            setIsScanning(false);
            return;
          }
          const recognizedResult = await recognizeText(photo.uri);
          if (recognizedResult && recognizedResult.blocks && isScanningRef.current) {
            const parsedData = parseOcrResult(recognizedResult.blocks);
            
            // Eğer TC Kimlik No yakalanırsa işlemi durdur ve veriyi döndür
            if (parsedData.tcKimlikNo) {
              stopScanning();
              onScanSuccess(parsedData);
              onClose();
              return;
            }
          }
        }
      } catch (error) {
        console.log("OCR capture error", error);
      }
    }
    
    if (isScanningRef.current) {
      timeoutRef.current = setTimeout(scanLoop, 400); // Daha hızlı okuma
    }
  };

  const manualCapture = async () => {
    if (cameraRef.current) {
      try {
        setIsScanning(true); // Göstergeyi aktif et
        const photo = await cameraRef.current.takePictureAsync({
          quality: 1, // En yüksek kalite
          skipProcessing: false, // Manuel çekimde netleştirme yapsın
          base64: false
        });
        if (photo && photo.uri) {
          if (!recognizeText) {
            alert("OCR is not supported in this environment");
            setIsScanning(false);
            return;
          }
          const recognizedResult = await recognizeText(photo.uri);
          if (recognizedResult && recognizedResult.blocks) {
            const parsedData = parseOcrResult(recognizedResult.blocks);
            if (parsedData.tcKimlikNo) {
              stopScanning();
              onScanSuccess(parsedData);
              onClose();
              return;
            } else {
              alert("T.C. Kimlik Numarası okunamadı, lütfen kimliği ekrana ortalayıp daha net bir fotoğraf çekin.");
            }
          }
        }
      } catch (error) {
        console.log("Manual capture error", error);
      } finally {
        setIsScanning(false);
      }
    }
  };

  if (!visible) return null;

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <Modal visible={visible} animationType="slide" transparent={false}>
        <View style={styles.container}>
          <Text style={{ textAlign: 'center', marginBottom: 20, fontSize: 16 }}>Kamera izni gerekiyor.</Text>
          <TouchableOpacity onPress={requestPermission} style={styles.button}>
            <Text style={styles.buttonText}>İzin Ver</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onClose} style={[styles.button, {backgroundColor: 'red'}]}>
            <Text style={styles.buttonText}>Kapat</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={styles.container}>
        <CameraView 
          style={styles.camera} 
          ref={cameraRef} 
          facing="back" 
          animateShutter={false} 
          autofocus="on"
          zoom={0.05} 
          enableTorch={isTorchOn}
        >
          
          <View style={styles.overlay}>
            <Text style={styles.infoText}>Kimliği veya Plakayı Kutunun İçine Yerleştirin</Text>
            <View style={styles.scanBox} />
            <Text style={styles.subText}>Otomatik Olarak Taranacaktır...</Text>
            {isScanning && <ActivityIndicator size="large" color="#00ff00" style={{marginTop: 20}} />}
          </View>
          
          <View style={styles.bottomControls}>
            {/* El Feneri Butonu */}
            <TouchableOpacity style={styles.torchButton} onPress={() => setIsTorchOn(!isTorchOn)}>
              <MaterialCommunityIcons name={isTorchOn ? "flashlight-off" : "flashlight"} size={28} color="black" />
            </TouchableOpacity>

            {/* Manuel Fotoğraf Çekme Butonu */}
            <TouchableOpacity style={styles.captureButton} onPress={manualCapture}>
              <MaterialCommunityIcons name="camera-iris" size={40} color="white" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <MaterialCommunityIcons name="close" size={32} color="white" />
            </TouchableOpacity>
          </View>

        </CameraView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#000'
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanBox: {
    width: 320,
    height: 220,
    borderWidth: 2,
    borderColor: '#00ff00',
    backgroundColor: 'transparent',
    borderRadius: 10,
    marginTop: 20
  },
  infoText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 10,
    borderRadius: 8
  },
  subText: {
    color: '#00ff00',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 15,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 5,
    borderRadius: 5
  },
  bottomControls: {
    position: 'absolute',
    bottom: 50,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center'
  },
  closeButton: {
    backgroundColor: 'red',
    padding: 15,
    borderRadius: 50,
    elevation: 5,
    marginHorizontal: 15
  },
  captureButton: {
    backgroundColor: '#1976d2',
    padding: 20,
    borderRadius: 50,
    elevation: 5,
    marginHorizontal: 15
  },
  torchButton: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 50,
    elevation: 5,
    marginHorizontal: 15
  },
  button: {
    backgroundColor: '#103d7d',
    padding: 15,
    borderRadius: 5,
    marginHorizontal: 20,
    marginBottom: 10
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 16
  }
});
