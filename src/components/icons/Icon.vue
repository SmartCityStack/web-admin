<template>
	<component :is="iconList[props.name]" :color="props.color" :size="props.size" />
</template>
<script setup>
import IconEnvironment from '@/components/icons/IconEnvironment.vue'
import IconClimate from '@/components/icons/IconClimate.vue'
import IconCigarette from '@/components/icons/IconCigarette.vue'
import IconGum from '@/components/icons/IconGum.vue'
import IconWastebin from '@/components/icons/IconWastebin.vue'
import IconWater from '@/components/icons/IconWater.vue'
import IconContact from '@/components/icons/IconContact.vue'
import IconMobility from '@/components/icons/IconMobility.vue'
import IconBus from '@/components/icons/IconBus.vue'
import IconBurger from '@/components/icons/IconBurger.vue'
import IconEnergy from '@/components/icons/IconEnergy.vue'
import IconSolarpanel from '@/components/icons/IconSolarpanel.vue'
import IconBroom from '@/components/icons/IconBroom.vue'
import IconCitizens from '@/components/icons/IconCitizens.vue'
import IconGirl from '@/components/icons/IconGirl.vue'
import IconBoy from '@/components/icons/IconBoy.vue'
import IconPdf from '@/components/icons/IconPdf.vue'
import IconHands from '@/components/icons/IconHands.vue'
import IconBike from '@/components/icons/IconBike.vue'
import IconCity from '@/components/icons/IconCity.vue'
import IconWindrad from '@/components/icons/IconWindrad.vue'
import IconWind from '@/components/icons/IconWind.vue'
import IconTemperatur from '@/components/icons/IconTemperatur.vue'
import IconLuftfeuchtigkeit from '@/components/icons/IconLuftfeuchtigkeit.vue'
import IconNiederschlag from '@/components/icons/IconNiederschlag.vue'
import IconTaupunkt from '@/components/icons/IconTaupunkt.vue'
import IconRunner from '@/components/icons/IconRunner.vue'
import IconAdministration from '@/components/icons/IconAdministration.vue'
import IconCulture from './IconCulture.vue'


const props = defineProps({
	name: {
		default: 'environment'
	},
	color: {},
	size: {
		default: 45
	}
})

const iconList = {
	environment: IconEnvironment,
	climate: IconClimate,
	cigarette: IconCigarette,
	gum: IconGum,
	wastebin: IconWastebin,
	water: IconWater,
	contact: IconContact,
	mobility: IconMobility,
	bus: IconBus,
	burger: IconBurger,
	energy: IconEnergy,
	solarpanel: IconSolarpanel,
	broom: IconBroom,
	citizens: IconCitizens,
	girl: IconGirl,
	boy: IconBoy,
	pdf: IconPdf,
	hands: IconHands,
	bike: IconBike,
	windrad: IconWindrad,
	city: IconCity,
	wind: IconWind,
	temperatur: IconTemperatur,
	luftfeuchtigkeit: IconLuftfeuchtigkeit,
	niederschlag: IconNiederschlag,
	taupunkt: IconTaupunkt,
	runner: IconRunner,
	administration :IconAdministration,
	culture: IconCulture,



}
</script>
