const fs = require('fs');
const path = require('path');

const filePath = path.join('D:', 'E-Zabıta', 'EZabita', 'src', 'screens', 'MesajScreen.js');
let content = fs.readFileSync(filePath, 'utf8');

const regex = /myMessageWrapper: \{\s*elevation: 1,\s*shadowColor: '#000',\s*shadowOpacity: 0.15,\s*shadowRadius: 1,\s*shadowOffset: \{ width: 0, height: 1 \},\s*\}/g;

const fixedPart = `myMessageWrapper: {
    alignSelf: 'flex-end',
  },
  otherMessageWrapper: {
    alignSelf: 'flex-start',
  },
  senderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    marginBottom: 4,
  },
  senderAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 6,
  },
  senderAvatarIcon: {
    marginRight: 4,
  },
  senderName: {
    fontSize: 11,
    color: '#075e54',
    fontFamily: 'Roboto-Bold',
  },
  bubble: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 1,
    shadowOffset: { width: 0, height: 1 },
  }`;

content = content.replace(regex, fixedPart);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Styles fixed');
