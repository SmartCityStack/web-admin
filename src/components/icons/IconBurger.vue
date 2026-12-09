<template>
    <svg :stroke="props.color" :width="props.size" :height="props.size" viewBox="0 0 55 34" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 2H52.5" stroke-width="4" stroke-linecap="round"/>
    <path d="M2 16.5H52.5" stroke-width="4" stroke-linecap="round"/>
    <path d="M2 31.5H52.5" stroke-width="4" stroke-linecap="round"/>
    </svg>

</template>
<script setup>
	const props = defineProps({
		color:{
			default: '#000'
		},
        size: {
            default: 45
        }
	})
</script>