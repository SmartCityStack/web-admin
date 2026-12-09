<template>
<svg :stroke="props.color" :width="props.size" :height="props.size" viewBox="0 0 512 512" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve" xmlns:serif="http://www.serif.com/" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5;">
    <g transform="matrix(1,0,0,1,-2.26153,-568.131)">
        <g id="Kontakt" transform="matrix(32,0,0,2,2.26153,568.131)">
            <g transform="matrix(0.0295186,0,0,0.481878,-0.948126,-312.029)">
                <path d="M233.631,910.4C218.542,915.437 202.2,918.193 185.139,918.193C108.99,918.193 47.167,863.298 47.167,795.683C47.167,728.069 108.99,673.174 185.139,673.174C261.288,673.174 323.112,728.069 323.112,795.683C323.112,830.213 306.988,861.426 281.067,883.704C296.059,911.387 317.523,931.503 314.33,931.818C283.297,934.874 252.615,921.285 233.631,910.4Z" style="fill:none;stroke-width:17.47px;"/>
            </g>
            <g transform="matrix(-0.0294217,0.533511,0.0293008,0.413659,-3.38686,-307.704)">
                <path d="M440.936,714.63C441.039,718.728 438.936,728.656 438.655,732.5C437.072,754.182 420.972,825.927 276.971,822.549C173.538,820.123 150.477,788.942 143.719,777.275C138.052,767.492 130.547,749.395 128.658,731.693C128.625,731.375 128.206,712.821 128.206,712.821C128.206,696.051 140.152,682.456 154.889,682.456L184.733,682.456C208.388,682.456 227.565,704.279 227.565,731.2L227.565,748.968L342.26,743.492L341.743,722.871C341.068,695.961 359.69,673.524 383.337,672.756L413.168,671.787C427.899,671.309 440.181,684.51 440.601,701.274L440.936,714.63Z" style="fill:none;stroke-width:12.44px;"/>
            </g>
            <g transform="matrix(0.03125,0,0,0.5,-0.0799533,-283.773)">
                <circle cx="70.617" cy="713.756" r="22.26" style="fill:none;stroke-width:16.67px;"/>
            </g>
            <g transform="matrix(0.03125,0,0,0.5,2.31016,-283.773)">
                <circle cx="70.617" cy="713.756" r="22.26" style="fill:none;stroke-width:16.67px;"/>
            </g>
            <g transform="matrix(0.03125,0,0,0.5,4.70027,-283.773)">
                <circle cx="70.617" cy="713.756" r="22.26" style="fill:none;stroke-width:16.67px;"/>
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