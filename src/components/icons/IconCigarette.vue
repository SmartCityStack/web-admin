<template>
	<svg :stroke="props.color" :width="props.size" :height="props.size" viewBox="0 0 512 512" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve" xmlns:serif="http://www.serif.com/" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5;">
    <g transform="matrix(1,0,0,1,-4203.62,-1837.92)">
        <g id="Zigarette" transform="matrix(32,0,0,2,4203.62,1837.92)">
            <g transform="matrix(1.34544,0,0,1.34544,-0.359337,-41.6983)">
                <g>
                    <g transform="matrix(0.0287979,0,0,0.5,-90.4221,-931.709)">
                        <rect x="3162.47" y="2084.1" width="208.743" height="70.636" style="fill:none;stroke-width:3.22px;"/>
                    </g>
                    <g transform="matrix(0.024498,0,0,0.5,-70.8123,-931.709)">
                        <path d="M3359.22,2084.1L3371.22,2154.74L3322.92,2154.74L3289.42,2134.37L3243.62,2154.74L3162.47,2154.74L3162.47,2084.1L3242.03,2107.47L3297.92,2076.62L3359.22,2084.1Z" style="fill:none;stroke-width:3.45px;"/>
                    </g>
                </g>
                <g>
                    <g transform="matrix(0.03125,0,0,0.5,-97.3505,-965.007)">
                        <path d="M3158.27,2198.84L3160.53,2200.35" style="fill:none;stroke-width:3.1px;"/>
                    </g>
                    <g transform="matrix(0.03125,0,0,0.5,-96.8351,-977.139)">
                        <path d="M3158.27,2198.84L3160.53,2200.35" style="fill:none;stroke-width:3.1px;"/>
                    </g>
                    <g transform="matrix(0.03125,0,0,0.5,-96.114,-965.76)">
                        <path d="M3158.27,2198.84L3160.53,2200.35" style="fill:none;stroke-width:3.1px;"/>
                    </g>
                    <g transform="matrix(0.03125,0,0,0.5,-95.9636,-977.516)">
                        <path d="M3158.27,2198.84L3160.53,2200.35" style="fill:none;stroke-width:3.1px;"/>
                    </g>
                </g>
            </g>
        </g>
    </g>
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