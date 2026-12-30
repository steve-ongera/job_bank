// src/pages/Contact.jsx
import SendForm from '../../components/SendForm.jsx'
import Field from '../../components/Field.jsx'
import Page from '../../components/Page.jsx'
import { api } from '../../services/api'

const Contact = () => <Page title="Contact us">
  <SendForm send={api.messages.create} label="Send message" done="Message sent.">
    <Field label="Name" name="name" required /><Field label="Email" name="email" type="email" required />
    <Field label="Subject" name="subject" required /><Field label="Message" name="message" type="textarea" maxLength="4000" required />
  </SendForm>
</Page>

export default Contact
