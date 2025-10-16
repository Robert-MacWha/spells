<script lang="ts">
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
        onCastSpell: (userActions: UserAction[]) => void;
    }

    let {name, description, imageUrl, userActions, onCastSpell}: Props = $props();
</script>

<div class="card" style="width: 18rem;">
    <img src={imageUrl} alt="Card top" class="card-img-top">
    <div class="card-body">
        <h5 class="card-title">{name}</h5>
        <p class="card-text">{description}</p>
        <button class="btn btn-primary" onclick={() => onCastSpell(userActions)}>Cast Spell</button>
    </div>
</div>