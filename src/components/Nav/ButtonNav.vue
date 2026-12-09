<template>
	<RouterLink ref="link" :to="props.to" custom v-slot="{ href, navigate, isActive, isExactActive }">
		<a class="button-nav" :href="href" @click="handleClick"
			:class="[isActive && 'router-link-active', isExactActive && 'router-link-exact-active']">
			<span class="icon">
				<Icon size="45" :name="props.icon" :color="!isActive ? props.color : '#fff'" />
			</span>
			<span class="text" :style="{ color: !isActive ? props.color : '#fff' }">{{ props.label }}</span>
		</a>
	</RouterLink>
</template>
<script setup>
import { ref } from 'vue'
import Icon from '@/components/icons/Icon.vue'
import { useRouter } from 'vue-router';

const props = defineProps({
	label: {
		type: String,
		default: 'Button'
	},
	icon: {

	},
	to: {
		type: String,
		default: '/'
	},
	color: {
		default: '#000'
	},
})

const emit = defineEmits(['click']);

const router = useRouter();

const hover = ref(false)

const handleClick = (event) => {
	event.preventDefault();
	emit('click', event);
	router.push(props.to);
};


</script>
<style scoped lang="scss">
.router-link-active {
	background-color: v-bind('props.color');
	color: #fff
}

.button-nav {
	width: 100%;
	display: flex;
	align-items: center;
	font-size: 17px;
	padding: 10px 0;

	.icon {
		margin-left: 37px;

		@media screen and (max-width: 800px) {
			margin-left: 0px;
		}

	}

	.text {
		margin-left: 10px;
	}

	@media screen and (max-width: 800px) {
		justify-content: center;
	}
}
</style>
