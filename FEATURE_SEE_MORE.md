# See More Feature Implementation

## Overview
This feature implements a "See More" functionality for creator profile pages where visitors see only 3 photos initially and need to login to see more content. After login, users can access their purchased content for 14 days.

## Features Implemented

### 1. Preview Limitation
- Non-logged users see only the first 3 photos from a creator's profile
- A "Login to See More" button appears if there are more than 3 photos
- Logged users who haven't clicked "See More" also see only 3 photos initially

### 2. Login Requirement
- Clicking "See More" opens the login modal for non-logged users
- After login, all content becomes visible
- The button changes to "See More Content" for logged users

### 3. 14-Day Access Period
- Purchased content is accessible for exactly 14 days from purchase date
- After 14 days, content becomes locked again
- Visual indicator shows remaining days for each unlocked item
- Console logs show remaining days for debugging

### 4. Enhanced User Experience
- Clear messaging about the 14-day access period
- Visual feedback for unlocked content with remaining days
- Smooth transitions between preview and full content views

## Technical Implementation

### Frontend Changes
- **CreatorProfilePage.tsx**: Main implementation with preview logic
- **Index.tsx**: Updated buttons to link to demo profile and open login modal

### Backend Changes
- **webhook.js**: Added unlock record creation with purchase date
- **payment.js**: Updated verify-payment endpoint to include purchase date

### Database Schema
Unlock records now include:
```javascript
{
  viewerId: string,
  contentId: string,
  purchaseDate: Timestamp,  // NEW: When content was purchased
  unlockedAt: Timestamp     // When unlock record was created
}
```

## Usage

### For Visitors
1. Visit a creator's profile (e.g., `/u/demo`)
2. See only 3 photos initially
3. Click "Login to See More" to access all content
4. After login, see all content and previously purchased items

### For Logged Users
1. See all content after login
2. Purchased content shows remaining days
3. Content automatically locks after 14 days

### For Creators
1. Share profile link with fans
2. Fans see preview and are encouraged to login
3. Better conversion rates due to preview limitation

## Configuration
- `PREVIEW_LIMIT = 3`: Number of photos shown in preview
- `PURCHASE_ACCESS_DAYS = 14`: Days content remains unlocked after purchase

## Testing
1. Visit `/u/demo` as non-logged user
2. Verify only 3 photos are visible
3. Click "Login to See More"
4. Login and verify all content is visible
5. Purchase content and verify 14-day timer appears

## Benefits
- **Better Conversion**: Preview limitation encourages login
- **User Retention**: 14-day access period encourages return visits
- **Clear Expectations**: Users know exactly how long they have access
- **Improved UX**: Smooth flow from preview to full access 