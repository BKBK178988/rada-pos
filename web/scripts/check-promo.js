const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkPromotions() {
  const setting = await prisma.settings.findUnique({
    where: { key: 'promotionSettings' }
  });
  
  if (setting) {
    const data = JSON.parse(setting.value);
    console.log('Promotion Settings:');
    console.log('- enabled:', data.enabled);
    console.log('- showOnOrderPage:', data.showOnOrderPage);
    console.log('- autoSlide:', data.autoSlide);
    console.log('- slideInterval:', data.slideInterval);
    console.log('- promotions count:', data.promotions?.length || 0);
    
    if (data.promotions?.length > 0) {
      data.promotions.forEach((p, i) => {
        console.log('  Promo', i+1, ':', p.title, '- isActive:', p.isActive, '- hasImage:', !!p.imageUrl);
      });
    }
  } else {
    console.log('No promotion settings found in database');
  }
  
  await prisma.$disconnect();
}

checkPromotions();
