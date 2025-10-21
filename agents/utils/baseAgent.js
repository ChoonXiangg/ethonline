/**
 * Base Agent Class for ASI Alliance Integration
 * Provides common functionality for all agents in the payroll system
 */

class BaseAgent {
  constructor(name, description) {
    this.name = name;
    this.description = description;
    this.status = 'idle';
    this.lastExecution = null;
    this.errors = [];
  }

  /**
   * Log agent activity
   */
  log(message, level = 'info') {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      agent: this.name,
      level,
      message
    };
    console.log(`[${timestamp}] [${this.name}] ${level.toUpperCase()}: ${message}`);
    return logEntry;
  }

  /**
   * Set agent status
   */
  setStatus(status) {
    this.status = status;
    this.log(`Status changed to: ${status}`);
  }

  /**
   * Record error
   */
  recordError(error) {
    this.errors.push({
      timestamp: new Date().toISOString(),
      error: error.message || error,
      stack: error.stack
    });
    this.log(`Error: ${error.message || error}`, 'error');
  }

  /**
   * Execute agent task - to be overridden by child classes
   */
  async execute(input) {
    throw new Error(`Execute method must be implemented by ${this.name}`);
  }

  /**
   * Validate input data
   */
  validateInput(input, requiredFields) {
    const missing = requiredFields.filter(field => !input[field]);
    if (missing.length > 0) {
      throw new Error(`Missing required fields: ${missing.join(', ')}`);
    }
    return true;
  }

  /**
   * Get agent health status
   */
  getHealth() {
    return {
      name: this.name,
      status: this.status,
      lastExecution: this.lastExecution,
      errorCount: this.errors.length,
      recentErrors: this.errors.slice(-5)
    };
  }
}

export default BaseAgent;
