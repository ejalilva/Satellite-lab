// One irrigation example, viewed from five points in the mission.
(() => {
  const stages=[
    ['Ask', 'Start in the field',
      'Two fields look equally green. A farmer and a hydrologist want to know which one lost more water to the air. What would they need to measure from space?',
      'ask-peanuts.jpg','Agricultural engineer Dean Evans checks peanut plants under sprinklers.','Peggy Greb, USDA Agricultural Research Service','https://www.ars.usda.gov/oc/images/photos/oct05/d221-1/'],
    ['Build', 'Build a thermometer for Earth',
      'Water evaporating from a leaf cools it, just as sweat cools your skin. Engineers build a sensor that can detect tiny differences in heat escaping from fields.',
      'build.png','Engineers prepare the Landsat 9 thermal sensor for testing at Goddard.','NASA','https://science.nasa.gov/mission/landsat/tirs/'],
    ['Launch', 'Put the sensor in orbit',
      'The sensor has to survive a rocket ride. The launch team tests the spacecraft, plans its path and sends it into an orbit that brings it back over the same farms.',
      'launch.jpg','An Atlas V lifts off with Landsat 9 in California.','NASA / Bill Ingalls','https://science.nasa.gov/blogs/earth-expeditions/2021/09/28/liftoff-for-landsat-9/'],
    ['Collect', 'Bring the measurements home',
      'As the satellite passes overhead, a ground antenna receives its signals. A team checks the readings, locates each pixel on Earth and flags clouds that hide the fields.',
      'collect.jpg','The Landsat receiving station at the USGS EROS Center in South Dakota.','USGS','https://science.nasa.gov/mission/landsat-9/mission-details/'],
    ['Answer', 'Take the map back to the farmer',
      'Scientists combine surface temperatures with weather data to estimate water loss. The farmer compares the map with field records. Now there’s a new question. Could we grow the same crop with less water?',
      'answer-et.jpg','Yun Yang, Feng Gao and Martha Anderson examine maps of crop water loss.','Peggy Greb, USDA Agricultural Research Service','https://www.ars.usda.gov/oc/images/photos/sept20/d4216-1/']
  ]
  const jobs=[
    ['Farmer',0,'You know when each field was watered and which crops are growing. You ask whether the water saved in one field cost you any yield.'],
    ['Hydrologist',0,'You ask where the water went. Did it soak into the soil, flow to a stream or return to the air through plants? You plan measurements to find out.'],
    ['Instrument engineer',1,'You build the thermal sensor and point it at objects of known temperature. Can it tell two surfaces apart when they differ by just a degree?'],
    ['Optics technician',1,'You align mirrors and test the image. If the view is blurry, two neighboring fields could look like one.'],
    ['Aerospace engineer',2,'You plan the path into orbit and test whether the spacecraft can withstand the vibration of launch.'],
    ['Flight controller',2,'After the rocket releases the spacecraft, you check its power, orientation and first signals. Is it pointing at Earth?'],
    ['Ground station engineer',3,'You aim a large antenna at a moving satellite and check that the data arrived before the satellite disappears over the horizon.'],
    ['Software developer',3,'You turn packets of numbers into images. Your code catches missing data so a gap never looks like a cold field.'],
    ['Geospatial AI engineer',3,'You teach a model to spot clouds and shadows. You test it on unfamiliar farms before trusting the pixels it keeps.'],
    ['Remote sensing scientist',4,'You combine thermal images with wind and humidity, then compare your water estimates with measurements made in the field.'],
    ['GIS developer',4,'You build a map that lets the farmer tap two fields and compare how much water each lost this month.'],
    ['Science communicator',4,'You explain why two green fields can lose different amounts of water. The farmer’s next question sends the team back to the start.']
  ]
  const find=id=>document.getElementById(id)
  const wheel=document.querySelector('.cycle')
  const add=(tag,container,text)=>{
    const node=document.createElement(tag)
    node.textContent=text||''
    container.append(node)
    return node
  }
  const steps=stages.map(([name,,,photo,caption,credit,url],i)=>{
    const button=add('button',wheel)
    button.className='cyclePoint'
    button.setAttribute('aria-label','Stage '+(i+1)+' · '+name)
    const image=add('img',button)
    image.src='media/'+photo
    image.alt=''
    add('span',button,(i+1)+' · '+name)
    button.onclick=()=>choose(i)
    const li=add('li',find('stageCredits'),caption+' ')
    const a=add('a',li,credit)
    a.href=url
    a.rel='noopener'
    a.target='_blank'
    return button
  })
  const controls=jobs.map(([name,stage],j)=>{
    const btn=add('button',find('jobButtons'),name)
    btn.onclick=()=>{
      choose(stage,j)
      const box=wheel.getBoundingClientRect(), head=document.querySelector('header.top').offsetHeight
      if(box.top<head||box.bottom>innerHeight){
        const target=matchMedia('(max-width:760px)').matches?steps[stage]:wheel
        target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
      }
    }
    return btn
  })
  function choose(i,j=-1,record=true){
    const [label,title,description,photo,caption]=stages[i]
    steps.forEach((button,n)=>button.setAttribute('aria-pressed',String(i===n)))
    controls.forEach((button,n)=>{
      button.setAttribute('aria-pressed',String(n===j))
      button.classList.toggle('related',j===-1&&jobs[n][1]===i)
    })
    find('stagePhoto').src='media/'+photo
    find('stagePhoto').alt=caption
    find('stageNo').textContent='Stage '+(i+1)+' of 5 · '+label
    find('stageTitle').textContent=j<0?title:jobs[j][0]
    find('stageText').textContent=j<0?description:jobs[j][2]
    const next=(i+1)%stages.length
    find('nextStage').textContent=next?'Next · '+stages[next][0]:'Ask the next question'
    find('nextStage').onclick=()=>choose(next)
    if(record)window.logActivity?.('choice',{control:j<0?'careerStage':'careerJob',index:j<0?i+1:j+1,value:i+1})
  }
  choose(0,-1,false)
})()
