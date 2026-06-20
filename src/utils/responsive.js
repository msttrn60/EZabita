import { Dimensions, PixelRatio, Platform, useWindowDimensions } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

/**
 * Cihazın tablet olup olmadığını belirleyen boolean.
 * iOS'ta isPad, Android'de en kısa kenar >= 600dp ise tablet kabul edilir.
 */
export const isTablet = Platform.OS === 'ios' ? Platform.isPad : Math.min(SCREEN_WIDTH, SCREEN_HEIGHT) >= 600;

/**
 * Ekranın o anki yönünü (Portrait veya Landscape) döner.
 * @returns {'PORTRAIT' | 'LANDSCAPE'}
 */
export function getOrientation() {
  const { width, height } = Dimensions.get('window');
  return width < height ? 'PORTRAIT' : 'LANDSCAPE';
}

/**
 * Ekran yönü değiştiğinde otomatik olarak tetiklenen (re-render) hook.
 * @returns {'PORTRAIT' | 'LANDSCAPE'}
 */
export function useOrientation() {
  const { width, height } = useWindowDimensions();
  return width < height ? 'PORTRAIT' : 'LANDSCAPE';
}

/**
 * Hem yazı boyutlarını hem de buton/konteynır boyutlarını 
 * cihazın genişliğine ve tipine (Tablet/Telefon) göre ölçeklendirir.
 */
export function getResponsiveSize(size) {
  const { width, height } = Dimensions.get('window');

  // Dinamik MAX_SCALE: 
  // Telefonlar için %20 (1.2), 
  // Tabletlerde buton ve alanların daha verimli görünmesi için %80 (1.8) büyüme sınırı.
  const dynamicMaxScale = isTablet ? 1.8 : 1.2;

  const currentScale = width / 375;
  const scale = Math.min(currentScale, dynamicMaxScale);

  const newSize = size * scale;
  return Math.round(PixelRatio.roundToNearestPixel(newSize));
}

// Mevcut kodlardaki getFontSize çağrılarının çalışmaya devam etmesi için alias oluşturuyoruz
export const getFontSize = getResponsiveSize;