// Rückfragen und Hinweise, die auf dem Handy und im Browser funktionieren.
// Im Browser kennt React Native keine Knöpfe in Alert.alert, darum dort
// window.confirm (Rückfrage) bzw. window.alert (Hinweis).
import { Alert as NativeAlert, Platform, type AlertButton } from 'react-native';

function alert(title: string, message?: string, buttons?: AlertButton[]): void {
  if (Platform.OS !== 'web') {
    NativeAlert.alert(title, message, buttons);
    return;
  }
  const text = message ? `${title}\n\n${message}` : title;
  const action = buttons?.find((b) => b.style !== 'cancel');
  const hasCancel = buttons?.some((b) => b.style === 'cancel') ?? false;
  if (action && hasCancel) {
    if (window.confirm(text)) action.onPress?.();
    else buttons?.find((b) => b.style === 'cancel')?.onPress?.();
    return;
  }
  window.alert(text);
  action?.onPress?.();
}

export const Alert = { alert };
