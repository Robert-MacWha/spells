<script lang="ts">
    import type { WalletState } from '@web3-onboard/core';
    import type { Hex } from 'viem';
    import { decodeTransaction, formatAddress, formatArgument } from '$lib/utils/transactionDecoder';
    import { onMount } from 'svelte';

    interface UserAction {
        to: string;
        value: string;
        data: string;
    }

    interface Props {
        name: string;
        description: string;
        imageUrl: string;
        chainId: string;
        userActions: UserAction[];
        wallet: WalletState | null;
    }

    let {name, description, imageUrl, chainId, userActions, wallet}: Props = $props();

    interface DecodedAction {
        to: string;
        value: string;
        ethValue: string;
        functionName?: string;
        args?: readonly unknown[];
        isPlainTransfer: boolean;
        error?: string;
    }

    let decodedActions: DecodedAction[] = $state([]);
    let isDecoding = $state(false);

    function getChainName(chainIdHex: string): string {
        const chainNames: Record<string, string> = {
            '0x1': 'Ethereum Mainnet',
            '0xaa36a7': 'Sepolia',
            '0x2105': 'Base'
        };
        return chainNames[chainIdHex] || `Chain ${chainIdHex}`;
    }

    onMount(async () => {
        isDecoding = true;
        const apiKey = import.meta.env.VITE_ETHERSCAN_API_KEY;

        // Convert hex chainId to decimal for Etherscan API
        const chainIdDecimal = parseInt(chainId, 16);

        const decoded = await Promise.all(
            userActions.map(action =>
                decodeTransaction(
                    action.to as Hex,
                    action.value,
                    action.data as Hex,
                    apiKey,
                    chainIdDecimal
                )
            )
        );

        decodedActions = decoded;
        isDecoding = false;
    });

    async function handleCastSpell() {
        if (!wallet) {
            alert('Please connect your wallet first');
            return;
        }

        // Validate user is on the correct chain
        const currentChainId = wallet.chains[0].id;
        if (currentChainId !== chainId) {
            alert(`This spell requires ${getChainName(chainId)}. Please switch networks.`);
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

        <div>
            <h6>Transaction Preview</h6>
            {#if isDecoding}
                <p>Decoding transactions...</p>
            {:else}
                {#each decodedActions as action, index}
                    <div>
                        <strong>Transaction {index + 1} of {decodedActions.length}</strong>
                        <p>To: {formatAddress(action.to)}</p>
                        {#if action.ethValue !== '0'}
                            <p>Value: {action.ethValue} ETH</p>
                        {/if}
                        {#if action.isPlainTransfer}
                            <p>Type: ETH Transfer</p>
                        {:else if action.error}
                            <p>Function: {action.error}</p>
                        {:else if action.functionName}
                            <p>Function: {action.functionName}</p>
                            {#if action.args && action.args.length > 0}
                                <p>Arguments:</p>
                                <ul>
                                    {#each action.args as arg}
                                        <li>{formatArgument(arg)}</li>
                                    {/each}
                                </ul>
                            {/if}
                        {:else}
                            <p>Type: Contract Interaction</p>
                        {/if}
                        <hr>
                    </div>
                {/each}
            {/if}
        </div>

        <button class="btn btn-primary" onclick={handleCastSpell}>Cast Spell</button>
    </div>
</div>