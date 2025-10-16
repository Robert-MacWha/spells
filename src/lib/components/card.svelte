<script lang="ts">
    import type { WalletState } from '@web3-onboard/core';
    import type { Hex } from 'viem';

    interface UserAction {
        to: string;
        value: string;
        data: string;
    }

    interface Props {
        name: string;
        description: string;
        imageUrl: string;
        userActions: UserAction[];
        wallet: WalletState | null;
    }

    let {name, description, imageUrl, userActions, wallet}: Props = $props();

    async function handleCastSpell() {
        if (!wallet) {
            alert('Please connect your wallet first');
            return;
        }

        try {
            const provider = wallet.provider;
            const account = wallet.accounts[0].address;

            // Format calls for EIP-5792 wallet_sendCalls
            const calls = userActions.map(action => {
                const call: any = {
                    to: action.to as Hex,
                    value: `0x${BigInt(action.value).toString(16)}` as Hex,
                };

                // Only include data if it's not empty "0x"
                if (action.data && action.data !== "0x") {
                    call.data = action.data as Hex;
                }

                return call;
            });

            // Use wallet_sendCalls for batched transactions
            // MetaMask's smart account will handle bundling and execution
            const bundleId = await provider.request({
                method: 'wallet_sendCalls',
                params: [{
                    version: '2.0.0',
                    chainId: wallet.chains[0].id,
                    from: account,
                    calls: calls,
                    atomicRequired: false,
                }]
            });

            console.log('Bundle ID:', bundleId);
            alert(`Cast spell with ${userActions.length} batched transaction(s)! Bundle: ${bundleId}`);
        } catch (error) {
            console.error('Failed to cast spell:', error);
            alert('Failed to cast spell: ' + (error as Error).message);
        }
    }
</script>

<div class="card" style="width: 18rem;">
    <img src={imageUrl} alt="Card top" class="card-img-top">
    <div class="card-body">
        <h5 class="card-title">{name}</h5>
        <p class="card-text">{description}</p>
        <button class="btn btn-primary" onclick={handleCastSpell}>Cast Spell</button>
    </div>
</div>