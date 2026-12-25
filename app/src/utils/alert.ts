import { Alert as Native, type AlertButton } from 'react-native';

/** Android's back button should close a question, which React Native leaves off by default. */
export const Alert = {
  alert: (title: string, message?: string, buttons?: AlertButton[]) => Native.alert(title, message, buttons, { cancelable: true }),
};
