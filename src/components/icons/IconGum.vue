<template>
	<svg :stroke="props.color" :width="props.size" :height="props.size" viewBox="0 0 512 512" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve" xmlns:serif="http://www.serif.com/" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5;">
    <g transform="matrix(1,0,0,1,-4790.55,-1837.92)">
        <g id="Kaugummi" transform="matrix(32,0,0,2,4790.55,1837.92)">
            <g>
                <g transform="matrix(0.0191352,-0.308239,0.025298,0.402043,-95.8627,143.396)">
                    <rect x="2436.59" y="1979.35" width="443.647" height="125.233" style="fill:none;stroke-width:4.11px;"/>
                </g>
                <g transform="matrix(0.0063474,-0.102247,0.0225799,0.358845,-50.5977,-405.768)">
                    <rect x="2436.59" y="1979.35" width="443.647" height="125.233" style="fill:none;stroke-width:5.57px;"/>
                </g>
                <g transform="matrix(0.03125,0,0,0.5,-76.1436,-918.962)">
                    <path d="M2871.62,1896.62L2871.74,1927.25L2832.87,1927.26L2832.87,1962.48L2801.22,1963.82L2797.38,1993.62" style="fill:none;stroke-width:4.17px;"/>
                </g>
                <g transform="matrix(0.0124093,-0.199895,0.0118216,0.187872,-49.747,281.73)">
                    <rect x="2436.59" y="1979.35" width="443.647" height="125.233" style="fill:none;stroke-width:7.6px;"/>
                </g>
                <g transform="matrix(0.03125,0,0,0.5,-76.1436,-918.962)">
                    <path d="M2510.37,2168.81L2609.81,2266.23" style="fill:none;stroke-width:4.17px;"/>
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