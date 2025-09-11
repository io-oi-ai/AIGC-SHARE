# Chimer Share - Permission Justification

## Required Permissions

### 1. activeTab
**Purpose**: Access the current tab's content when the user activates the extension
**Usage**: 
- Extract selected text and images from AI platforms
- Inject content scripts only when user initiates an action
- No background access to tabs

### 2. contextMenus
**Purpose**: Add right-click menu option for generating share cards
**Usage**:
- Provide "Generate Share Card" option in context menu
- Main user interaction method for the extension
- Only activated when user right-clicks on selected content

### 3. clipboardWrite
**Purpose**: Allow users to copy generated share cards to clipboard
**Usage**:
- Copy the generated image card to clipboard for easy sharing
- User-initiated action via "Copy" button
- Essential for sharing functionality

### 4. scripting
**Purpose**: Inject content scripts to extract and process page content
**Usage**:
- Extract AI-generated images and prompts from supported platforms
- Process selected content for share card generation
- Only runs on user action, not automatically

### 5. downloads
**Purpose**: Allow users to save generated share cards as image files
**Usage**:
- Download the generated share card as PNG file
- User-initiated action via "Download" button
- Essential for saving and sharing functionality

## Host Permissions

Host permissions are required to:
1. Extract images from AI platforms' CDNs
2. Process content from supported AI platforms
3. Handle CORS restrictions for image loading

Supported platforms:
- ChatGPT/OpenAI
- Google Gemini/Bard
- Claude.ai
- Bing Create
- Midjourney
- Ideogram

## Privacy Commitment

- No data collection or storage
- No tracking or analytics
- All processing happens locally in the browser
- No external servers or APIs used
- User content never leaves their device

## Minimal Permission Policy

We follow the principle of least privilege:
- Only request permissions essential for core functionality
- No background permissions
- No storage or cookies access
- No broad host permissions (only specific AI platforms)
- All actions are user-initiated

## Removed Permissions

The following permissions were removed as they were not essential:
- ❌ storage - Not needed, no data persistence required
- ❌ notifications - Removed, errors handled silently in console
- ❌ tabs - Using activeTab instead for better privacy
- ❌ <all_urls> - Using specific host permissions instead