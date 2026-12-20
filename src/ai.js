import {FilesetResolver,ObjectDetector} from '@mediapipe/tasks-vision'
let detector
export async function detect(image){
 if(!detector)detector=await ObjectDetector.createFromOptions(await FilesetResolver.forVisionTasks('/wasm'),{baseOptions:{modelAssetPath:'/model.tflite',delegate:'CPU'},scoreThreshold:.23,maxResults:8,runningMode:'IMAGE'})
 return detector.detect(image).detections
}
