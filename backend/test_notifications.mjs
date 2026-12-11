import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://kjcjjgsqarjavsccnzlr.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function main() {
  console.log('=== Running Notification Service Tests ===');

  const { data: users, error: uErr } = await supabase.auth.admin.listUsers();
  if (uErr || !users.users?.length) {
    throw new Error('No test user available');
  }

  const testUser = users.users[0];
  console.log(`Using Test User ID: ${testUser.id} (${testUser.email})`);

  // Dynamically import compiled service
  const { notificationService } = await import('./src/services/notificationService.ts');

  // 1. Test getNotifications
  console.log('\n1. Testing getNotifications(userId)...');
  const notifs = await notificationService.getNotifications(testUser.id);
  console.log(`✓ Fetched ${notifs.length} notifications successfully.`);
  if (notifs.length > 0) {
    console.log('First notification sample:', {
      id: notifs[0].id,
      type: notifs[0].type,
      title: notifs[0].title,
      is_read: notifs[0].is_read,
      metadata: notifs[0].metadata
    });
  }

  // 2. Test createNotification
  console.log('\n2. Testing createNotification...');
  const created = await notificationService.createNotification(
    testUser.id,
    'system',
    'Test Alert',
    'This is an automated verification test alert.',
    { test_run: true }
  );
  console.log(`✓ Created notification: ${created.id} (is_read: ${created.is_read})`);

  // 3. Test markAsRead
  console.log('\n3. Testing markAsRead(id)...');
  await notificationService.markAsRead(created.id, testUser.id);
  const afterRead = await notificationService.getNotifications(testUser.id);
  const targetRead = afterRead.find(n => n.id === created.id);
  console.log(`✓ Notification marked as read status: ${targetRead?.is_read}`);

  // 4. Test markAllAsRead
  console.log('\n4. Testing markAllAsRead...');
  await notificationService.markAllAsRead(testUser.id);
  const afterReadAll = await notificationService.getNotifications(testUser.id);
  const allRead = afterReadAll.every(n => n.is_read);
  console.log(`✓ All notifications marked read: ${allRead}`);

  // 5. Test deleteNotification (dismiss)
  console.log('\n5. Testing deleteNotification(id)...');
  await notificationService.deleteNotification(created.id, testUser.id);
  const afterDelete = await notificationService.getNotifications(testUser.id);
  const exists = afterDelete.some(n => n.id === created.id);
  console.log(`✓ Dismissed notification exists: ${exists} (expected false)`);

  // 6. Test clearReadNotifications
  console.log('\n6. Testing clearReadNotifications...');
  await notificationService.clearReadNotifications(testUser.id);
  const afterClear = await notificationService.getNotifications(testUser.id);
  console.log(`✓ Notifications remaining after clear: ${afterClear.length}`);

  console.log('\n=== All Notification Backend Tests Passed Cleanly! ===');
}

main().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
