import BaseAgent from '../utils/baseAgent.js';

/**
 * Treasury Agent
 * Monitors company wallet balances across chains, tracks reserves,
 * and alerts when rebalancing is needed
 */

class TreasuryAgent extends BaseAgent {
  constructor(initialBalances = null) {
    super('Treasury Agent', 'Manages treasury operations and balance monitoring');

    // Treasury balances across chains - MUST be provided or fetched from on-chain data
    // In production, this should query actual blockchain balances via RPC
    if (!initialBalances) {
      console.warn('⚠️  Treasury Agent initialized without balance data. Please provide real on-chain balance data.');
    }

    this.treasuryBalances = initialBalances || {
      ethereum: {},
      arbitrum: {},
      polygon: {},
      base: {},
      optimism: {}
    };

    // Minimum balance thresholds for rebalancing alerts
    this.minimumThresholds = {
      ETH: 10,
      USDC: 50000,
      USDT: 50000,
      MATIC: 1000
    };

    this.rebalancingAlerts = [];
  }

  /**
   * Execute treasury check
   */
  async execute(input) {
    this.log('Executing treasury balance check...');

    const { checkBalance, requiredAssets } = input;

    if (!checkBalance) {
      return { status: 'skipped', message: 'Balance check not requested' };
    }

    // Get total balances across all chains
    const totalBalances = this.calculateTotalBalances();

    // Check if rebalancing is needed
    const rebalancingNeeded = this.checkRebalancingNeeds(totalBalances);

    // Check if we have sufficient funds for requested assets
    const sufficientFunds = this.checkSufficientFunds(requiredAssets, totalBalances);

    const result = {
      timestamp: new Date().toISOString(),
      balances: {
        byChain: this.treasuryBalances,
        total: totalBalances
      },
      rebalancingNeeded,
      rebalancingAlerts: this.rebalancingAlerts,
      sufficientFunds,
      status: 'completed'
    };

    // If rebalancing is needed, send alert to financial department
    if (rebalancingNeeded.length > 0) {
      this.sendRebalancingAlert(rebalancingNeeded);
    }

    this.log(`Treasury check completed. Sufficient funds: ${sufficientFunds}`);

    return result;
  }

  /**
   * Calculate total balances across all chains
   */
  calculateTotalBalances() {
    const totals = {};

    for (const chain in this.treasuryBalances) {
      for (const asset in this.treasuryBalances[chain]) {
        if (!totals[asset]) {
          totals[asset] = 0;
        }
        totals[asset] += this.treasuryBalances[chain][asset];
      }
    }

    return totals;
  }

  /**
   * Check if rebalancing is needed based on thresholds
   */
  checkRebalancingNeeds(totalBalances) {
    const needsRebalancing = [];

    for (const asset in this.minimumThresholds) {
      const balance = totalBalances[asset] || 0;
      const threshold = this.minimumThresholds[asset];

      if (balance < threshold) {
        needsRebalancing.push({
          asset,
          currentBalance: balance,
          threshold,
          deficit: threshold - balance
        });
      }
    }

    return needsRebalancing;
  }

  /**
   * Check if we have sufficient funds for required assets
   */
  checkSufficientFunds(requiredAssets, totalBalances) {
    if (!requiredAssets || requiredAssets.length === 0) {
      return true;
    }

    for (const requirement of requiredAssets) {
      const { asset, amount } = requirement;
      const available = totalBalances[asset] || 0;

      if (available < amount) {
        this.log(`Insufficient funds for ${asset}. Required: ${amount}, Available: ${available}`, 'warning');
        return false;
      }
    }

    return true;
  }

  /**
   * Send rebalancing alert to financial department
   * This would integrate with notification system
   */
  sendRebalancingAlert(rebalancingNeeds) {
    const alert = {
      timestamp: new Date().toISOString(),
      type: 'REBALANCING_REQUIRED',
      severity: 'medium',
      details: rebalancingNeeds,
      recipient: 'financial-department'
    };

    this.rebalancingAlerts.push(alert);
    this.log(`Rebalancing alert sent to financial department for assets: ${rebalancingNeeds.map(r => r.asset).join(', ')}`, 'warning');

    // In production, this would send actual notifications
    // e.g., email, Slack, dashboard notification, etc.
    return alert;
  }

  /**
   * Get balance for specific chain and asset
   */
  getBalance(chain, asset) {
    return this.treasuryBalances[chain]?.[asset] || 0;
  }

  /**
   * Update balance (for testing/simulation)
   */
  updateBalance(chain, asset, amount) {
    if (!this.treasuryBalances[chain]) {
      this.treasuryBalances[chain] = {};
    }
    this.treasuryBalances[chain][asset] = amount;
    this.log(`Updated ${chain} ${asset} balance to ${amount}`);
  }

  /**
   * Get all rebalancing alerts
   */
  getRebalancingAlerts() {
    return this.rebalancingAlerts;
  }

  /**
   * Clear rebalancing alerts
   */
  clearRebalancingAlerts() {
    this.rebalancingAlerts = [];
    this.log('Cleared all rebalancing alerts');
  }
}

export default TreasuryAgent;
