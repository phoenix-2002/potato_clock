class AudioManager {
  private audio: HTMLAudioElement | null = null;
  private supportedFormats = ['wav', 'mp3', 'ogg'];

  /**
   * Play audio file with specified volume
   */
  play(filePath: string, volume: number): void {
    try {
      // Stop any currently playing audio
      this.stop();

      // Validate volume range
      const normalizedVolume = Math.max(0, Math.min(100, volume)) / 100;

      // Create new audio element
      this.audio = new Audio(filePath);
      this.audio.volume = normalizedVolume;

      // Play the audio
      this.audio.play().catch((error) => {
        console.error('Failed to play audio:', error);
        // Fallback: try to play default sound or show visual notification only
      });
    } catch (error) {
      console.error('Error in AudioManager.play:', error);
    }
  }

  /**
   * Stop currently playing audio
   */
  stop(): void {
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.currentTime = 0;
        this.audio = null;
      } catch (error) {
        console.error('Error stopping audio:', error);
      }
    }
  }

  /**
   * Check if a file path has a valid audio format
   */
  isValidAudioFile(filePath: string): boolean {
    if (!filePath || typeof filePath !== 'string') {
      return false;
    }

    const extension = filePath.split('.').pop()?.toLowerCase();
    return extension ? this.supportedFormats.includes(extension) : false;
  }

  /**
   * Get list of supported audio formats
   */
  getSupportedFormats(): string[] {
    return [...this.supportedFormats];
  }

  /**
   * Test if audio playback is available
   */
  isAudioAvailable(): boolean {
    try {
      return typeof Audio !== 'undefined';
    } catch {
      return false;
    }
  }
}

export default AudioManager;
