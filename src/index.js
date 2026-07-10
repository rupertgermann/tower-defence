import Phaser from 'phaser';
import MapSelectScene from './scenes/MapSelectScene.js';
import GameScene from './scenes/GameScene.js';
import UIScene from './scenes/UIScene.js';
import gameSettings from './config/gameSettings.js';

// Game configuration
const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 1280,
  height: 720,
  transparent: true,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false,
    },
  },
  scene: [MapSelectScene, GameScene, UIScene],
  callbacks: {
    preBoot(game) {
      game.registry.set('settings', gameSettings);
    },
  },
};

// Initialize the game
new Phaser.Game(config);
