import BaseAgent from '../utils/baseAgent.js';

/**
 * Coordinator Agent
 * Manages employee payment schedules, validates recipient addresses,
 * and coordinates with other agents to structure payment requests
 */

class CoordinatorAgent extends BaseAgent {
  constructor() {
    super('Coordinator Agent', 'Coordinates payment details and schedules');

    // Employee database (in production, this would be from a real database)
    this.employeeDatabase = new Map();

    // Default payment schedule options
    this.scheduleOptions = {
      monthly: { frequency: 'monthly', dayOfMonth: 1 },
      biweekly: { frequency: 'biweekly', dayOfWeek: 5 },
      weekly: { frequency: 'weekly', dayOfWeek: 5 }
    };
  }

  /**
   * Execute coordination of payment details
   */
  async execute(input) {
    this.log('Executing payment coordination...');

    const { employeeInput, treasuryStatus } = input;

    // Parse employee input (could be natural language from ASI:One chat)
    const parsedRequest = this.parseEmployeeRequest(employeeInput);

    // Validate recipient address
    const validAddress = this.validateAddress(parsedRequest.recipientAddress);
    if (!validAddress) {
      throw new Error('Invalid recipient address provided');
    }

    // Get or create employee profile
    const employeeProfile = this.getOrCreateEmployeeProfile(
      parsedRequest.employeeId || 'default-employee',
      parsedRequest
    );

    // Structure the payment details
    const paymentDetails = this.structurePaymentDetails(parsedRequest, employeeProfile);

    // Calculate required assets and amounts
    const requiredAssets = this.calculateRequiredAssets(paymentDetails);

    // Validate against treasury
    if (!treasuryStatus.sufficientFunds) {
      this.log('Insufficient treasury funds for request', 'warning');
    }

    const result = {
      timestamp: new Date().toISOString(),
      employeeId: parsedRequest.employeeId,
      paymentDetails,
      requiredAssets,
      schedule: parsedRequest.schedule || employeeProfile.defaultSchedule,
      recipientAddress: parsedRequest.recipientAddress,
      chains: this.determineTargetChains(paymentDetails),
      status: 'coordinated'
    };

    this.log('Payment coordination completed successfully');

    return result;
  }

  /**
   * Parse employee request from natural language or structured input
   */
  parseEmployeeRequest(input) {
    // Handle structured input
    if (typeof input === 'object' && !input.naturalLanguage) {
      return {
        employeeId: input.employeeId,
        recipientAddress: input.recipientAddress,
        paymentSplit: input.paymentSplit || [],
        totalAmount: input.totalAmount,
        schedule: input.schedule,
        preferredChains: input.preferredChains || []
      };
    }

    // Handle natural language input (simplified parser)
    // In production, this would use ASI:One's NLP capabilities
    const text = input.naturalLanguage || input.toString();

    const parsed = {
      employeeId: this.extractEmployeeId(text),
      recipientAddress: this.extractAddress(text),
      paymentSplit: this.extractPaymentSplit(text),
      schedule: this.extractSchedule(text)
    };

    return parsed;
  }

  /**
   * Extract payment split from text
   * Example: "50% ETH and 50% USDC" -> [{asset: 'ETH', percentage: 50}, {asset: 'USDC', percentage: 50}]
   */
  extractPaymentSplit(text) {
    const splits = [];
    const pattern = /(\d+)%\s*(\w+)/g;
    let match;

    while ((match = pattern.exec(text)) !== null) {
      splits.push({
        asset: match[2].toUpperCase(),
        percentage: parseFloat(match[1])
      });
    }

    // Default to 100% USDC if no split specified
    if (splits.length === 0) {
      splits.push({ asset: 'USDC', percentage: 100 });
    }

    return splits;
  }

  /**
   * Extract recipient address from text
   */
  extractAddress(text) {
    // Look for Ethereum-style address
    const ethAddressPattern = /0x[a-fA-F0-9]{40}/;
    const match = text.match(ethAddressPattern);
    return match ? match[0] : null;
  }

  /**
   * Extract employee ID from text
   */
  extractEmployeeId(text) {
    // Look for employee ID pattern or use default
    const idPattern = /employee[:\s]+([A-Z0-9-]+)/i;
    const match = text.match(idPattern);
    return match ? match[1] : `EMP-${Date.now()}`;
  }

  /**
   * Extract schedule from text
   */
  extractSchedule(text) {
    const textLower = text.toLowerCase();

    if (textLower.includes('monthly')) {
      return this.scheduleOptions.monthly;
    } else if (textLower.includes('biweekly') || textLower.includes('bi-weekly')) {
      return this.scheduleOptions.biweekly;
    } else if (textLower.includes('weekly')) {
      return this.scheduleOptions.weekly;
    }

    // Default to monthly
    return this.scheduleOptions.monthly;
  }

  /**
   * Validate blockchain address
   */
  validateAddress(address) {
    if (!address) return false;

    // Basic Ethereum address validation
    const ethPattern = /^0x[a-fA-F0-9]{40}$/;
    return ethPattern.test(address);
  }

  /**
   * Get or create employee profile
   */
  getOrCreateEmployeeProfile(employeeId, requestData) {
    if (!this.employeeDatabase.has(employeeId)) {
      const newProfile = {
        employeeId,
        createdAt: new Date().toISOString(),
        defaultSchedule: this.scheduleOptions.monthly,
        paymentHistory: [],
        preferences: {
          defaultSplit: [{ asset: 'USDC', percentage: 100 }],
          preferredChains: ['ethereum']
        }
      };

      this.employeeDatabase.set(employeeId, newProfile);
      this.log(`Created new employee profile: ${employeeId}`);
    }

    return this.employeeDatabase.get(employeeId);
  }

  /**
   * Structure payment details into standardized format
   */
  structurePaymentDetails(parsedRequest, employeeProfile) {
    const paymentSplit = parsedRequest.paymentSplit && parsedRequest.paymentSplit.length > 0
      ? parsedRequest.paymentSplit
      : employeeProfile.preferences.defaultSplit;

    // Require totalAmount - no defaults
    if (!parsedRequest.totalAmount) {
      throw new Error('Total payment amount is required');
    }

    const totalAmount = parsedRequest.totalAmount;

    const details = paymentSplit.map(split => ({
      asset: split.asset,
      percentage: split.percentage,
      amount: (totalAmount * split.percentage) / 100,
      targetChain: this.selectOptimalChain(split.asset, parsedRequest.preferredChains)
    }));

    return details;
  }

  /**
   * Calculate required assets from payment details
   */
  calculateRequiredAssets(paymentDetails) {
    const assetMap = new Map();

    paymentDetails.forEach(detail => {
      const current = assetMap.get(detail.asset) || 0;
      assetMap.set(detail.asset, current + detail.amount);
    });

    return Array.from(assetMap.entries()).map(([asset, amount]) => ({
      asset,
      amount
    }));
  }

  /**
   * Determine target chains for payment
   */
  determineTargetChains(paymentDetails) {
    const chains = new Set();
    paymentDetails.forEach(detail => {
      if (detail.targetChain) {
        chains.add(detail.targetChain);
      }
    });
    return Array.from(chains);
  }

  /**
   * Select optimal chain for a given asset
   */
  selectOptimalChain(asset, preferredChains = []) {
    // Chain preferences by asset (simplified)
    const assetChainPreferences = {
      ETH: ['ethereum', 'arbitrum', 'optimism', 'base'],
      USDC: ['ethereum', 'polygon', 'arbitrum', 'base'],
      USDT: ['ethereum', 'polygon', 'arbitrum'],
      MATIC: ['polygon']
    };

    const options = assetChainPreferences[asset] || ['ethereum'];

    // Prefer user's preferred chains if available
    for (const chain of preferredChains) {
      if (options.includes(chain)) {
        return chain;
      }
    }

    // Return default chain for asset
    return options[0];
  }

  /**
   * Get employee profile
   */
  getEmployeeProfile(employeeId) {
    return this.employeeDatabase.get(employeeId);
  }

  /**
   * Update employee preferences
   */
  updateEmployeePreferences(employeeId, preferences) {
    const profile = this.employeeDatabase.get(employeeId);
    if (profile) {
      profile.preferences = { ...profile.preferences, ...preferences };
      this.employeeDatabase.set(employeeId, profile);
      this.log(`Updated preferences for employee: ${employeeId}`);
    }
  }
}

export default CoordinatorAgent;
