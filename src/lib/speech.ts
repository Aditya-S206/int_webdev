import * as SpeechSDK from "microsoft-cognitiveservices-speech-sdk";

const speechKey = import.meta.env.VITE_SPEECH_KEY;
const speechRegion = import.meta.env.VITE_SPEECH_REGION;

export async function recognizeSpeech(): Promise<string> {
  return new Promise((resolve, reject) => {
    const speechConfig =
      SpeechSDK.SpeechConfig.fromSubscription(
        speechKey,
        speechRegion
      );

    const audioConfig =
      SpeechSDK.AudioConfig.fromDefaultMicrophoneInput();

    const recognizer =
      new SpeechSDK.SpeechRecognizer(
        speechConfig,
        audioConfig
      );

    recognizer.recognizeOnceAsync(
      result => {
        resolve(result.text);
        recognizer.close();
      },
      err => {
        reject(err);
        recognizer.close();
      }
    );
  });
}