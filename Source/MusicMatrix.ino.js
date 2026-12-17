var MusicMatixINOTemplate = 
`var mainCPPTemplate = 
#include "config.h"
#include "USB.h"
#include "USBHIDKeyboard.h"
#include "esp32-hal-tinyusb.h"

USBHIDKeyboard Keyboard;

void setBitmaskValueAtIndex(uint32_t& bitmask, size_t index, bool value); //A function to do bitmask indexing tasks for you
size_t getBitmaskIndexFromCoords(size_t i, size_t j); //A function that returns the index of the bitmask that should be written/read to from two coords.
void enterDownloadMode(void); //A fuction that puts the ESP32-S3 into boot mode so it can download code faster

const uint8_t rowPins[] = { 9, 10, 11, 6 }; //An array storing the GPIO pin numbers for each row
const uint8_t columnPins[] = { 12, 13, 8, 7, 1, 2, 4, 5 }; //An array storing the GPIO pin numbers for each column

const size_t rowPinLength = sizeof(rowPins) / sizeof(rowPins[0]); //The length of rowPins[]
const size_t columnPinLength = sizeof(columnPins) / sizeof(columnPins[0]); //The length of columnPins[]

uint32_t stableClick = 0; //The current status of all the "stable" buttons in each frame
uint32_t previousStableClick = 0; //The previous status of all of the "stable" buttons in the frame
uint32_t previousFrameClick = 0; //The previous status of all of the buttons in the frame

unsigned int lastMillis = 0; //The last value of millis() that had action

const uint8_t shortcuts[32][3] = {
  { R1C1,  R1C2,  R1C3  },
  { R2C1,  R2C2,  R2C3  },
  { R3C1,  R3C2,  R3C3  },
  { R4C1,  R4C2,  R4C3  },
  { R5C1,  R5C2,  R5C3  },
  { R6C1,  R6C2,  R6C3  },
  { R7C1,  R7C2,  R7C3  },
  { R8C1,  R8C2,  R8C3  },
  { R9C1,  R9C2,  R9C3  },
  { R10C1, R10C2, R10C3 },
  { R11C1, R11C2, R11C3 },
  { R12C1, R12C2, R12C3 },
  { R13C1, R13C2, R13C3 },
  { R14C1, R14C2, R14C3 },
  { R15C1, R15C2, R15C3 },
  { R16C1, R16C2, R16C3 },
  { R17C1, R17C2, R17C3 },
  { R18C1, R18C2, R18C3 },
  { R19C1, R19C2, R19C3 },
  { R20C1, R20C2, R20C3 },
  { R21C1, R21C2, R21C3 },
  { R22C1, R22C2, R22C3 },
  { R23C1, R23C2, R23C3 },
  { R24C1, R24C2, R24C3 },
  { R25C1, R25C2, R25C3 },
  { R26C1, R26C2, R26C3 },
  { R27C1, R27C2, R27C3 },
  { R28C1, R28C2, R28C3 },
  { R29C1, R29C2, R29C3 },
  { R30C1, R30C2, R30C3 },
  { R31C1, R31C2, R31C3 },
  { R32C1, R32C2, R32C3 },
};


uint8_t boundKeys[256] = {};

void setup() {
  for (size_t i = 0; i < rowPinLength; i++) {
    pinMode(rowPins[i], OUTPUT);
    digitalWrite(rowPins[i], HIGH);
  }

  for (size_t i = 0; i < columnPinLength; i++) {
    pinMode(columnPins[i], INPUT_PULLUP);
  }

  digitalWrite(rowPins[0], LOW);
  delay(5);
  if (digitalRead(columnPins[0]) == LOW) {
    enterDownloadMode();
  } else {
    digitalWrite(rowPins[0], HIGH);
  }
  Keyboard.begin();
  USB.begin();
}

void loop() {
  unsigned int currentMillis = millis();
  if (currentMillis - lastMillis >= BUTTON_SAMPLE_RATE_MS) {
    uint32_t frameClick = 0;

    for (size_t i = 0; i < rowPinLength; i++) {
      digitalWrite(rowPins[i], LOW);
      delayMicroseconds(4);
      for (size_t j = 0; j < columnPinLength; j++) {
        if (digitalRead(columnPins[j]) == LOW) {
          setBitmaskValueAtIndex(frameClick, getBitmaskIndexFromCoords(i, j), 0b1);
        }
      }
      digitalWrite(rowPins[i], HIGH);
    }
    lastMillis = currentMillis;

    previousStableClick = stableClick;
    uint32_t frameChangesPress = ~(frameClick ^ previousFrameClick);
    stableClick = (previousStableClick & (~frameChangesPress)) | (frameClick & frameChangesPress);
    uint32_t stableFrameChanges = stableClick ^ previousStableClick;
    uint32_t stableFrameChangesPress = stableFrameChanges & stableClick;
    uint32_t stableFrameChangesDepress = stableFrameChanges & (~stableClick);

    previousFrameClick = frameClick;

    for (size_t i = 0; i < rowPinLength * columnPinLength; ++i) {
      if (stableFrameChangesPress & (1U << i)) {
        for (size_t j = 0; j < MAX_SHORTCUT_LENGTH; j++) {
          if (shortcuts[i][j] != 0) {
            boundKeys[shortcuts[i][j]]++;
            if (boundKeys[shortcuts[i][j]] == 1) {
              Keyboard.press(shortcuts[i][j]);
            }
          }
        }
      }
      if (stableFrameChangesDepress & (1U << i)) {
        for (size_t j = 0; j < MAX_SHORTCUT_LENGTH; j++) {
          if (boundKeys[shortcuts[i][j]] > 0) {
            boundKeys[shortcuts[i][j]]--;
          }
          if (boundKeys[shortcuts[i][j]] == 0) {
            Keyboard.release(shortcuts[i][j]);
          }
        }
      }
    }
  }
}

void setBitmaskValueAtIndex(uint32_t& bitmask, size_t index, bool value) {
  bitmask = (bitmask & ~(0b1u << index)) | (static_cast<uint32_t>(value) << index);
}

size_t getBitmaskIndexFromCoords(size_t i, size_t j) {
  return ((i * columnPinLength) + j);
}

void enterDownloadMode(void) {
  usb_persist_restart(RESTART_BOOTLOADER);
}`;

var MusicMatrixINO = MusicMatixINOTemplate;