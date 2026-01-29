// Subscription page JavaScript

let subscriptionData = {
    currentPlan: 'free',
    plans: {
        free: {
            name: 'Free',
            price: 0,
            features: [
                'Up to 10 tasks',
                'Basic calendar',
                '3 notes limit',
                'Email support'
            ]
        },
        pro: {
            name: 'Pro',
            price: 9.99,
            features: [
                'Unlimited tasks',
                'Advanced calendar',
                'Unlimited notes',
                'Priority support',
                'Basic analytics'
            ]
        },
        premium: {
            name: 'Premium',
            price: 19.99,
            features: [
                'Everything in Pro',
                'Advanced analytics',
                'Custom themes',
                'Team collaboration',
                'API access',
                'White-label options'
            ]
        }
    }
};

// Initialize subscription page
function initSubscription() {
    loadCurrentPlan();
    updateCurrentPlanDisplay();
}

// Load current plan from localStorage
function loadCurrentPlan() {
    const userData = getFromStorage('currentUser', {});
    subscriptionData.currentPlan = userData.subscriptionPlan || 'free';
}

// Update current plan display
function updateCurrentPlanDisplay() {
    const currentPlanElement = document.getElementById('currentPlan');
    if (currentPlanElement) {
        currentPlanElement.textContent = subscriptionData.currentPlan;
    }
    
    // Update plan buttons
    document.querySelectorAll('.plan-btn').forEach(btn => {
        const planCard = btn.closest('.pricing-card');
        if (planCard) {
            const planName = planCard.querySelector('.plan-header h3').textContent.toLowerCase();
            
            if (planName === subscriptionData.currentPlan) {
                btn.textContent = 'Current Plan';
                btn.className = 'btn btn-outline plan-btn current';
                btn.disabled = true;
            } else {
                btn.disabled = false;
                if (planName === 'free') {
                    btn.textContent = 'Downgrade to Free';
                    btn.className = 'btn btn-outline plan-btn';
                } else {
                    btn.textContent = `Upgrade to ${planName.charAt(0).toUpperCase() + planName.slice(1)}`;
                    btn.className = 'btn btn-primary plan-btn';
                }
            }
        }
    });
}

// Select plan
function selectPlan(planName) {
    if (planName === subscriptionData.currentPlan) {
        showToast('You are already on this plan', 'info');
        return;
    }
    
    // Show upgrade modal
    showUpgradeModal(planName);
}

// Show upgrade modal
function showUpgradeModal(planName) {
    const plan = subscriptionData.plans[planName];
    if (!plan) return;
    
    const modalTitle = document.getElementById('modalTitle');
    if (modalTitle) {
        modalTitle.textContent = `Upgrade to ${plan.name}`;
    }
    
    // Update modal content based on plan
    const modalBody = document.querySelector('#subscriptionModal .modal-body');
    if (modalBody) {
        modalBody.innerHTML = `
            <div class="upgrade-summary">
                <h4>You're upgrading to ${plan.name}</h4>
                <div class="price-summary">
                    <span class="new-price">$${plan.price}</span>
                    <span class="billing-period">/month</span>
                </div>
                <p>This is a mock upgrade process. In the full version, you'll be redirected to a secure payment processor.</p>
            </div>
            <div class="mock-payment">
                <h4>Payment Information (Mock)</h4>
                <input type="text" placeholder="4532 1234 5678 9012" class="form-input" disabled>
                <div style="display: flex; gap: 1rem;">
                    <input type="text" placeholder="12/25" class="form-input" disabled>
                    <input type="text" placeholder="123" class="form-input" disabled>
                </div>
                <input type="text" placeholder="John Doe" class="form-input" disabled>
            </div>
            <div class="modal-actions">
                <button class="btn btn-primary" onclick="processMockUpgrade('${planName}')">
                    Complete Upgrade ($${plan.price}/month)
                </button>
                <button class="btn btn-outline" onclick="closeSubscriptionModal()">Cancel</button>
            </div>
        `;
    }
    
    showModal('subscriptionModal');
}

// Process mock upgrade
function processMockUpgrade(planName) {
    const plan = subscriptionData.plans[planName];
    if (!plan) return;
    
    // Show loading state
    const upgradeBtn = document.querySelector('#subscriptionModal .btn-primary');
    if (upgradeBtn) {
        upgradeBtn.textContent = 'Processing...';
        upgradeBtn.disabled = true;
    }
    
    // Simulate processing time
    setTimeout(() => {
        // Update current plan
        subscriptionData.currentPlan = planName;
        
        // Save to user data
        const userData = getFromStorage('currentUser', {});
        userData.subscriptionPlan = planName;
        userData.upgradeDate = new Date().toISOString();
        saveToStorage('currentUser', userData);
        
        // Close modal
        closeSubscriptionModal();
        
        // Update UI
        updateCurrentPlanDisplay();
        
        // Show success message
        showToast(`Successfully upgraded to ${plan.name}! 🎉`, 'success');
        
        // Show upgrade celebration
        showUpgradeCelebration(plan);
    }, 1500);
}

// Close subscription modal
function closeSubscriptionModal() {
    hideModal('subscriptionModal');
}

// Show upgrade celebration
function showUpgradeCelebration(plan) {
    // Create celebration overlay
    const celebration = document.createElement('div');
    celebration.innerHTML = `
        <div style="
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            backdrop-filter: blur(5px);
        ">
            <div style="
                background: white;
                padding: 3rem;
                border-radius: 1rem;
                text-align: center;
                max-width: 400px;
                margin: 2rem;
                animation: celebrationSlide 0.5s ease-out;
            ">
                <div style="font-size: 4rem; margin-bottom: 1rem;">🎉</div>
                <h2 style="color: var(--primary-600); margin-bottom: 1rem;">Welcome to ${plan.name}!</h2>
                <p style="color: var(--text-secondary); margin-bottom: 2rem;">
                    You now have access to all ${plan.name} features. Enjoy your enhanced productivity experience!
                </p>
                <button class="btn btn-primary" onclick="this.closest('[style*=position]').remove()">
                    Start Exploring
                </button>
            </div>
        </div>
    `;
    
    // Add celebration animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes celebrationSlide {
            from {
                opacity: 0;
                transform: translateY(-30px) scale(0.9);
            }
            to {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }
    `;
    document.head.appendChild(style);
    document.body.appendChild(celebration);
    
    // Auto-remove after 10 seconds
    setTimeout(() => {
        if (celebration.parentNode) {
            celebration.remove();
        }
        if (style.parentNode) {
            style.remove();
        }
    }, 10000);
}

// FAQ accordion functionality
function setupFAQAccordion() {
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const question = item.querySelector('h4');
        if (question) {
            question.addEventListener('click', function() {
                const answer = item.querySelector('p');
                const isOpen = answer.style.display === 'block';
                
                // Close all other FAQ items
                faqItems.forEach(otherItem => {
                    if (otherItem !== item) {
                        const otherAnswer = otherItem.querySelector('p');
                        otherAnswer.style.display = 'none';
                        otherItem.classList.remove('open');
                    }
                });
                
                // Toggle current item
                if (isOpen) {
                    answer.style.display = 'none';
                    item.classList.remove('open');
                } else {
                    answer.style.display = 'block';
                    item.classList.add('open');
                }
            });
        }
    });
}

// Calculate savings for annual plans
function showAnnualDiscount() {
    const isAnnual = confirm('Switch to annual billing and save 20%?');
    if (isAnnual) {
        // Update pricing to show annual discount
        document.querySelectorAll('.pricing-card').forEach(card => {
            const amountEl = card.querySelector('.amount');
            const periodEl = card.querySelector('.period');
            
            if (amountEl && periodEl) {
                const monthlyPrice = parseFloat(amountEl.textContent.replace('$', ''));
                if (monthlyPrice > 0) {
                    const annualPrice = Math.round(monthlyPrice * 12 * 0.8); // 20% discount
                    const monthlyEquivalent = Math.round((annualPrice / 12) * 100) / 100;
                    
                    amountEl.innerHTML = `
                        <span style="font-size: 1rem; text-decoration: line-through; color: var(--text-muted);">
                            $${monthlyPrice}
                        </span><br>
                        $${monthlyEquivalent}
                    `;
                    periodEl.textContent = '/month (billed annually)';
                }
            }
        });
        
        showToast('Switched to annual billing with 20% savings!', 'success');
    }
}

// Compare plans functionality
function showPlanComparison() {
    const comparisonModal = document.createElement('div');
    comparisonModal.className = 'modal';
    comparisonModal.style.display = 'block';
    comparisonModal.innerHTML = `
        <div class="modal-content" style="max-width: 800px;">
            <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
            <h2>Plan Comparison</h2>
            <div style="overflow-x: auto;">
                <table style="width: 100%; border-collapse: collapse; margin-top: 1rem;">
                    <thead>
                        <tr style="background: var(--gray-50);">
                            <th style="padding: 1rem; text-align: left; border: 1px solid var(--border);">Feature</th>
                            <th style="padding: 1rem; text-align: center; border: 1px solid var(--border);">Free</th>
                            <th style="padding: 1rem; text-align: center; border: 1px solid var(--border);">Pro</th>
                            <th style="padding: 1rem; text-align: center; border: 1px solid var(--border);">Premium</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td style="padding: 0.75rem; border: 1px solid var(--border);">Tasks</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">10</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">Unlimited</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">Unlimited</td>
                        </tr>
                        <tr style="background: var(--gray-25);">
                            <td style="padding: 0.75rem; border: 1px solid var(--border);">Notes</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">3</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">Unlimited</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">Unlimited</td>
                        </tr>
                        <tr>
                            <td style="padding: 0.75rem; border: 1px solid var(--border);">Analytics</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">❌</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">Basic</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">Advanced</td>
                        </tr>
                        <tr style="background: var(--gray-25);">
                            <td style="padding: 0.75rem; border: 1px solid var(--border);">Custom Themes</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">❌</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">❌</td>
                            <td style="padding: 0.75rem; border: 1px solid var(--border); text-align: center;">✅</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;
    
    document.body.appendChild(comparisonModal);
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    initSubscription();
    setupFAQAccordion();
});