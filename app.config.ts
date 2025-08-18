import { ConfigContext, ExpoConfig } from "expo/config";

const IS_DEV = process.env.APP_VARIANT === 'development';
const IS_PREVIEW = process.env.APP_VARIANT === 'preview';

const getUniqueIdentifier = () => {
  if (IS_DEV) {
    return 'com.hashhealth.dev';
  }

  if (IS_PREVIEW) {
    return 'com.hashhealth.preview';
  }

  return 'com.hashhealth';
};

const getAppName = () => {
  if (IS_DEV) {
    return 'HashHealth(Dev)';
  }

  if (IS_PREVIEW) {
    return 'HashHealth(Preview)';
  }

  return 'HashHealth';
};



export default ({config}: ConfigContext): ExpoConfig => ({
    ...config,
    name: getAppName(),
    slug: "hashhealth",
    version: "1.0.0",
    orientation: "portrait",
    icon: './assets/applogo.png',
    scheme: "hashhealth",
    "userInterfaceStyle": "automatic",
    "newArchEnabled": true,
    owner: "pxl-brain",
    "splash": {
      "image": "./assets/images/splash-icon.png",
      "resizeMode": "contain",
      "backgroundColor": "#ffffff"
    },
    "ios": {
      "supportsTablet": true,
      "buildNumber": "2",
      "bundleIdentifier": getUniqueIdentifier(), 
      "splash": {
        "image": "./assets/images/splash-icon.png",
        "resizeMode": "contain",
        "backgroundColor": "#ffffff"
      },
      "infoPlist": {
        "ITSAppUsesNonExemptEncryption": false,
        "NSCameraUsageDescription": "Allow access to camera to take meal photos for nutrition analysis.",
        "NSPhotoLibraryUsageDescription": "Allow access to photo library to upload meal photos for nutrition analysis.",
        "CFBundleURLTypes": [
          {
            "CFBundleURLName": "hashhealth",
            "CFBundleURLSchemes": ["hashhealth"]
          }
        ]
      },
      icon: './assets/1024.png'
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/images/adaptive-icon.png",
        "backgroundColor": "#ffffff"
      },
      "splash": {
        "image": "./assets/images/splash-icon.png",
        "resizeMode": "contain",
        "backgroundColor": "#ffffff"
      },
      "package": getUniqueIdentifier(),
      "permissions": [
        "CAMERA",
        "READ_EXTERNAL_STORAGE",
        "WRITE_EXTERNAL_STORAGE"
      ],
      "intentFilters": [
        {
          "action": "VIEW",
          "autoVerify": true,
          "data": [
            {
              "scheme": "hashhealth"
            }
          ],
          "category": ["BROWSABLE", "DEFAULT"]
        }
      ]
    },
    "plugins": [
      "expo-router",
      [
        "expo-image-picker",
        {
          "photosPermission": "Allow HashHealth to access your photo library to upload meal photos for nutrition analysis.",
          "cameraPermission": "Allow HashHealth to access your camera to take meal photos for nutrition analysis."
        }
      ]
    ],
    "experiments": {
      "typedRoutes": true
    },
    "extra": {
      "router": {
        "origin": false
      },
      "eas": {
        "projectId": "b4822943-eaee-41b8-98c3-1fa170d3cf21"
      }
    },
    web: {
      favicon: './assets/hash-icon.png',
    },
  });

