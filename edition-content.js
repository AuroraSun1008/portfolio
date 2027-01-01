// Existing home images are referenced by their position in the original cover.
function editionContent(id,zh){
  const t=(en,cn)=>zh?cn:en;
  const projects={
    skillswap:[
      [t('Find a classmate','找到同学'),t('Start with the skill you need and look for someone on campus who can help.','从想学的技能出发，在校园里寻找能帮忙的同学。')],
      [t('A small question','一个小问题'),t('A single step can hold up a whole project.','一个步骤就可能卡住整个项目。'),t('Communities','社群'),t('See what people around you can teach.','看看身边的人能教什么。'),t('The ask','明确需求'),t('Agree on what to practice before meeting.','见面前先说清楚要练习什么。'),t('Confirmation','预约确认'),t('Give both people a time to return to.','让双方都能回看约好的时间。')],
      [t('Browse communities','浏览社群'),t('Explore groups around a shared interest.','通过共同兴趣找到学习伙伴。'),1],
      [t('Confirm a session','确认预约'),t('Check the booking before leaving the app.','离开应用前，核对这次预约。'),2]],
    kohler:[
      [t('A shared bathroom','共用的浴室'),t('When the fixture already works, what would bring someone back to an app?','当卫浴设备已经很好用，什么能让人再次打开应用？')],
      [t('Setting','场景'),t('Several people use the same room.','不同家庭成员使用同一间浴室。'),t('Fieldwork','实地走访'),t('Look at how a fixture is introduced in a showroom.','观察展厅里如何介绍设备。'),t('At home','回到家中'),t('Compare routines across the household.','对比家庭成员的日常习惯。'),t('Research question','研究问题'),t('Where could an app add value after setup?','设置完成后，应用还能提供什么价值？')],
      [t('Atlanta showroom','亚特兰大展厅'),t('What can a customer learn in person?','顾客能从现场体验中了解什么？'),1],
      [t('Household routines','家庭日常'),t('One room has to support different habits.','同一个空间要适应多种习惯。'),'kohler/household-setting.webp']],
    nightshift:[
      [t('Wind down','睡前放松'),t('An unfinished task can follow a student into bed.','没做完的事，会一直跟着学生到睡前。')],
      [t('Late study','深夜学习'),t('The workday slips into bedtime.','学习时间延伸到睡前。'),t('Racing thoughts','思绪不停'),t('Tomorrow’s list keeps replaying.','脑中反复想着明天的任务。'),t('Bedtime','准备入睡'),t('Choose sounds for the room.','为睡前环境搭配声音。'),t('Morning','次日早晨'),t('Review the night’s sleep.','回看昨晚的睡眠情况。')],
      [t('Set tasks aside','放下任务'),t('Write down what can wait until tomorrow.','记下可以留到明天的事。'),1],
      [t('Look back at the night','回看这一晚'),t('Open the sleep report in the morning.','早上打开睡眠报告。'),2]],
    peloton:[
      [t('A city league','城市联赛'),t('What could bring a rider back each week?','有什么能让骑行者每周都想回来？')],
      [t('Concept','概念'),t('A student proposal for Peloton.','面向 Peloton 的学生概念提案。'),t('Entry','参与'),t('Choose a ranked workout.','选择一场排位训练。'),t('Progress','进度'),t('Track the week within a season.','查看赛季内的每周进度。'),t('Team','团队'),t('Connect a personal ride to a city result.','让个人骑行与城市成绩产生联系。')],
      [t('Season dashboard','赛季面板'),t('See how this week fits into the season.','查看本周训练在赛季中的位置。'),1],
      [t('City championship','城市冠军赛'),t('Follow the standings across cities.','追踪各城市的排名。'),'peloton/city-championship.jpg']],
    deafconnect:[
      [t('From booking to the visit','从预约到就诊'),t('How can a Deaf patient follow the entire appointment visually?','聋人患者如何通过视觉信息了解整个就诊过程？')],
      [t('Find care','寻找医生'),t('Choose a provider on the phone.','在手机上选择医生。'),t('Arrive','到达医院'),t('Check the appointment details.','核对预约信息。'),t('Explain','沟通病情'),t('Share a screen during the conversation.','交流时与医生共用屏幕。'),t('Continue','继续护理'),t('Keep the next steps available to review.','保留后续步骤，方便回看。')],
      [t('Booking details','预约详情'),t('Review the confirmed visit.','查看已确认的就诊安排。'),2],
      [t('Shared conversation','共享对话'),t('Read the exchange from the patient’s side.','从患者一侧阅读对话。'),1]],
    sway:[
      [t('Hands on the mix','用双手混音'),t('How much movement should it take to hear a change?','手要移动多远，才能听出变化？')],
      [t('Input','输入'),t('Use gestures in the browser.','在浏览器中使用手势。'),t('Pitch','音高'),t('Bend the pitch as your hand moves.','移动手掌，改变音高。'),t('Rhythm','节奏'),t('One push triggers one drum hit.','向前推一次，触发一次鼓点。'),t('Visuals','视觉'),t('Translate changes in sound into motion.','用运动表现声音的变化。')],
      [t('First particle study','初版粒子实验'),t('Different tracks produced similar shapes.','不同曲目产生的形态太相似。'),'sway/baseline-02.webp'],
      [t('Prism Rush','Prism Rush'),t('Compare the revised particle movements.','对比调整后的粒子运动。'),'sway/final-02.webp']],
    fleura:[
      [t('Inside the glasshouse','走进温室'),t('Which flowers would you pick for someone?','你会为对方挑哪几枝花？')],
      [t('Enter','进入'),t('Step through the arch into the glasshouse.','穿过拱门，走进玻璃温室。'),t('Choose','选花'),t('Collect flowers in a basket.','把选好的花放进花篮。'),t('Arrange','插花'),t('Bring the stems together at the tie.','让花茎在绑扎处汇合。'),t('Send','寄送'),t('Turn the arrangement into a postcard.','把花束做成一张明信片。')],
      [t('Under the wrapping','包装纸之下'),t('Trace the stems to see how the bouquet holds together.','沿着花茎看花束如何固定。'),'fleura/stems.jpg'],
      [t('A postcard for someone','给对方的明信片'),t('See the bouquet from the recipient’s side.','从收件人的角度看花束。'),1]]
  };
  return projects[id];
}

// Front elevations in a 160 × 140 drafting area. Grid, leaders and dimensions
// are projected separately so the strokes remain fine as the paper approaches.
const studyLines={
  skillswap:['M15 20H92V70H50L30 88V70H15ZM67 77V99H110L129 117V99H145V48H100M28 36H76M28 46H60M83 84H127','M22 27H138V115H22ZM22 48H138M47 18V36M113 18V36M50 48V115M79 48V115M109 48V115M22 70H138M22 92H138M84 80L91 87L104 73'],
  kohler:['M24 120V33Q24 13 44 13H88Q104 13 104 34M73 44Q104 21 135 44V50H73ZM76 50L63 110M90 50L84 116M104 50V122M118 50L124 116M132 50L145 110M18 120H31','M80 10C69 32 39 63 39 84A41 41 0 0 0 121 84C121 63 91 32 80 10ZM49 83Q52 110 79 114M65 36Q95 74 94 92T80 125M80 10V125'],
  nightshift:['M91 15A54 54 0 1 0 142 83A50 50 0 0 1 91 15ZM111 21V52M96 36H126M64 28Q18 69 75 121M54 37Q32 80 100 116','M10 74H150M16 59V87M25 42V99M34 53V92M43 23V117M52 36V110M61 61V83M70 45V99M79 53V96M88 12V128M97 34V109M106 57V93M115 49V98M124 34V110M133 52V93M142 67V81'],
  peloton:['M37 121A31 31 0 1 0 37 59A31 31 0 1 0 37 121M124 121A31 31 0 1 0 124 59A31 31 0 1 0 124 121M37 90L59 41H109L77 90H37L59 41L77 90M124 90L103 23H122L114 36M59 41L53 26H41H67M67 103L86 77','M26 119V72H62V119M62 119V38H98V119M98 119V85H134V119M14 119H146M80 38V9L111 17L80 25M34 78H53M71 44H90M106 92H126'],
  deafconnect:['M32 78V46Q32 36 42 42L51 66V26Q58 15 64 26V57V14Q71 4 78 14V57V22Q85 12 92 22V61V36Q99 27 106 36V79Q106 112 82 122H56Q32 109 32 78ZM51 66Q77 63 78 91M118 44Q140 66 118 88M127 35Q161 66 127 97','M38 14H122V126H38ZM38 31H122M38 109H122M70 118H90M54 44H105V68H69L60 78V68H54ZM77 78H108V95H77M63 56H95'],
  sway:['M20 70A60 60 0 1 0 140 70A60 60 0 1 0 20 70M31 70A49 49 0 1 0 129 70A49 49 0 1 0 31 70M60 70A20 20 0 1 0 100 70A20 20 0 1 0 60 70M80 64V76M74 70H86M144 15L143 60L106 93L98 87L133 54V15Z','M14 17H146V123H14ZM39 28V112M66 28V112M94 28V112M121 28V112M28 40H50V51H28ZM55 84H77V95H55ZM83 64H105V75H83ZM110 32H132V43H110Z'],
  fleura:['M80 58C18 5 106 -15 83 51C123 -12 163 66 91 58C160 82 94 126 84 68C72 129 9 81 72 61C2 78 23 2 80 58ZM80 68Q74 94 92 133M83 113Q90 86 133 92Q113 119 83 113ZM83 113L133 92','M13 115V66A67 53 0 0 1 147 66V115ZM13 66H147M35 115V66Q35 27 80 13Q125 27 125 66V115M80 13V66M59 115V77H101V115M13 87H59M101 87H147']
};
